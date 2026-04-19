<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;
use Config\Services;

class AiAssistant extends ResourceController
{
    protected $format = 'json';

    private const CASHIER_DAILY_LIMIT = 50;
    private const DEFAULT_PROVIDER_ORDER = 'ollamafreeapi,deepseek,gemini,openai';
    private const OLLAMAFREEAPI_DEFAULT_MODEL = 'gpt-oss:20b';
    private const OLLAMAFREEAPI_DEFAULT_FALLBACK_MODELS = 'llama3.2:3b,deepseek-r1:latest,smollm2:135m';
    private const DEEPSEEK_DEFAULT_MODEL = 'deepseek-chat';
    private const OPENAI_DEFAULT_MODEL = 'gpt-5-mini';
    private const GEMINI_DEFAULT_MODEL = 'gemini-2.0-flash';

    public function chat()
    {
        $json = $this->request->getJSON(true) ?? [];
        $message = trim((string) ($json['message'] ?? ''));

        if ($message === '') {
            return $this->respondError(400, 'Pertanyaan untuk AI wajib diisi.');
        }

        $history = $this->normalizeHistory($json['history'] ?? []);
        $messageMode = $this->detectMessageMode($message);
        $effectiveHistory = $messageMode === 'casual' ? [] : $history;
        $clientContext = $this->pruneValue($json['context'] ?? []);
        $snapshot = $this->buildOperationalSnapshot();
        $instructions = $this->buildInstructions($snapshot, $clientContext, $messageMode);
        $usageMeta = $this->getUsageMeta($json);

        if ($usageMeta['limit'] !== null && $usageMeta['used'] >= $usageMeta['limit']) {
            $limitText = (string) $usageMeta['limit'];

            return $this->respondError(429, 'Batas chat AI harian sudah habis (' . $limitText . ' chat per hari). Coba lagi besok.', [
                'data' => $usageMeta,
            ]);
        }

        $providers = $this->getConfiguredProviders();
        if ($providers === []) {
            return $this->respondError(500, 'Belum ada provider AI yang dikonfigurasi. Isi OPENAI_API_KEY atau GEMINI_API_KEY di .env backend.');
        }

        $results = [];

        foreach ($providers as $provider) {
            if ($provider['name'] === 'ollamafreeapi') {
                $result = $this->requestOllamaFreeApi($provider, $instructions, $effectiveHistory, $message, $messageMode);
            } elseif ($provider['name'] === 'gemini') {
                $result = $this->requestGemini($provider, $instructions, $effectiveHistory, $message);
            } elseif ($provider['name'] === 'deepseek') {
                $result = $this->requestDeepSeek($provider, $instructions, $effectiveHistory, $message);
            } else {
                $result = $this->requestOpenAi($provider, $instructions, $effectiveHistory, $message);
            }

            $results[] = $result;

            if ($result['ok'] === true) {
                $usageMeta = $this->incrementUsage($usageMeta);

                return $this->respond([
                    'status' => 200,
                    'message' => 'Balasan AI berhasil dibuat.',
                    'data' => [
                        'answer' => $result['answer'],
                        'provider' => $result['provider'],
                        'model' => $result['model'],
                        'usage' => $usageMeta,
                        'attempted_providers' => array_map(static fn(array $item): string => $item['provider'], $results),
                    ],
                ]);
            }

            if (!$result['retryable']) {
                break;
            }
        }

        $finalStatus = 502;
        foreach ($results as $result) {
            if (!empty($result['status'])) {
                $finalStatus = $result['status'];
                break;
            }
        }

        $usageMeta['attempted_providers'] = array_map(static fn(array $item): string => $item['provider'], $results);

        return $this->respondError($finalStatus, $this->buildProviderFailureMessage($results), [
            'data' => $usageMeta,
        ]);
    }

    private function getConfiguredProviders(): array
    {
        $order = trim((string) env('AI_PROVIDER_ORDER')) ?: self::DEFAULT_PROVIDER_ORDER;
        $requestedProviders = array_values(array_unique(array_filter(array_map(
            static fn(string $item): string => strtolower(trim($item)),
            explode(',', $order)
        ))));

        $providers = [];

        foreach ($requestedProviders as $providerName) {
            if ($providerName === 'ollamafreeapi') {
                $enabled = strtolower(trim((string) env('OLLAMAFREEAPI_ENABLED')));
                if ($enabled !== 'false' && $enabled !== '0') {
                    $providers[] = [
                        'name' => 'ollamafreeapi',
                        'model' => trim((string) env('OLLAMAFREEAPI_MODEL')) ?: self::OLLAMAFREEAPI_DEFAULT_MODEL,
                    ];
                }
            }

            if ($providerName === 'deepseek') {
                $apiKey = trim((string) env('DEEPSEEK_API_KEY'));
                if ($apiKey !== '') {
                    $providers[] = [
                        'name' => 'deepseek',
                        'api_key' => $apiKey,
                        'model' => trim((string) env('DEEPSEEK_MODEL')) ?: self::DEEPSEEK_DEFAULT_MODEL,
                    ];
                }
            }

            if ($providerName === 'openai') {
                $apiKey = trim((string) env('OPENAI_API_KEY'));
                if ($apiKey !== '') {
                    $providers[] = [
                        'name' => 'openai',
                        'api_key' => $apiKey,
                        'model' => trim((string) env('OPENAI_MODEL')) ?: self::OPENAI_DEFAULT_MODEL,
                    ];
                }
            }

            if ($providerName === 'gemini') {
                $apiKey = trim((string) env('GEMINI_API_KEY'));
                if ($apiKey !== '') {
                    $providers[] = [
                        'name' => 'gemini',
                        'api_key' => $apiKey,
                        'model' => trim((string) env('GEMINI_MODEL')) ?: self::GEMINI_DEFAULT_MODEL,
                    ];
                }
            }
        }

        return $providers;
    }

    private function requestOllamaFreeApi(array $provider, string $instructions, array $history, string $message, string $messageMode): array
    {
        $candidateModels = $this->getOllamaFreeApiCandidateModels($provider['model']);
        $lastMessage = 'Semua node publik OllamaFreeAPI gagal merespons.';
        $lastStatus = 503;
        $prompt = $this->buildOllamaFreeApiPrompt($instructions, $history, $message, $messageMode);

        foreach ($candidateModels as $candidateModel) {
            $servers = $this->getOllamaFreeApiServers($candidateModel);
            if ($servers === []) {
                $lastStatus = 503;
                $lastMessage = 'Model OllamaFreeAPI ' . $candidateModel . ' tidak punya node publik aktif di katalog lokal.';
                continue;
            }

            shuffle($servers);

            foreach (array_slice($servers, 0, 2) as $server) {
                $serverUrl = rtrim((string) ($server['ip_port'] ?? ''), '/');
                if ($serverUrl === '') {
                    continue;
                }

                $payload = [
                    'model' => $candidateModel,
                    'prompt' => $prompt,
                    'stream' => false,
                    'options' => [
                        'temperature' => 0.3,
                        'top_p' => 0.9,
                        'num_predict' => 500,
                    ],
                ];

                try {
                    $client = Services::curlrequest(['timeout' => 12]);
                    $response = $client->post($serverUrl . '/api/generate', [
                        'http_errors' => false,
                        'headers' => [
                            'Content-Type' => 'application/json',
                        ],
                        'json' => $payload,
                    ]);

                    $statusCode = $response->getStatusCode();
                    $body = json_decode((string) $response->getBody(), true) ?? [];

                    if ($statusCode >= 400) {
                        $lastStatus = $statusCode;
                        $lastMessage = $candidateModel . ': ' . $this->mapOllamaFreeApiErrorMessage($statusCode, $body['error'] ?? '');
                        continue;
                    }

                    $answer = trim((string) ($body['response'] ?? ''));
                    if ($answer === '') {
                        $lastStatus = 502;
                        $lastMessage = $candidateModel . ': Node OllamaFreeAPI merespons tanpa teks jawaban.';
                        continue;
                    }

                    return [
                        'ok' => true,
                        'provider' => 'ollamafreeapi',
                        'model' => $candidateModel,
                        'answer' => $answer,
                        'status' => 200,
                        'message' => 'OK',
                        'retryable' => false,
                    ];
                } catch (\Throwable $e) {
                    $lastStatus = 502;
                    $lastMessage = $candidateModel . ': Node OllamaFreeAPI gagal dihubungi: ' . $e->getMessage();
                }
            }
        }

        return [
            'ok' => false,
            'provider' => 'ollamafreeapi',
            'model' => $provider['model'],
            'status' => $lastStatus,
            'message' => $lastMessage,
            'retryable' => true,
        ];
    }

    private function getOllamaFreeApiCandidateModels(string $primaryModel): array
    {
        $fallbackModelsRaw = trim((string) env('OLLAMAFREEAPI_FALLBACK_MODELS')) ?: self::OLLAMAFREEAPI_DEFAULT_FALLBACK_MODELS;
        $fallbackModels = array_filter(array_map(
            static fn(string $item): string => trim($item),
            explode(',', $fallbackModelsRaw)
        ));

        return array_values(array_unique(array_merge([$primaryModel], $fallbackModels)));
    }

    private function requestDeepSeek(array $provider, string $instructions, array $history, string $message): array
    {
        $messages = [[
            'role' => 'system',
            'content' => $instructions,
        ]];

        foreach ($history as $item) {
            $messages[] = [
                'role' => $item['role'],
                'content' => $item['content'],
            ];
        }

        $messages[] = [
            'role' => 'user',
            'content' => $message,
        ];

        $payload = [
            'model' => $provider['model'],
            'messages' => $messages,
            'max_tokens' => 500,
            'stream' => false,
        ];

        try {
            $client = Services::curlrequest(['timeout' => 45]);
            $response = $client->post('https://api.deepseek.com/chat/completions', [
                'http_errors' => false,
                'headers' => [
                    'Authorization' => 'Bearer ' . $provider['api_key'],
                    'Content-Type' => 'application/json',
                ],
                'json' => $payload,
            ]);

            $statusCode = $response->getStatusCode();
            $body = json_decode((string) $response->getBody(), true) ?? [];

            if ($statusCode >= 400) {
                return [
                    'ok' => false,
                    'provider' => 'deepseek',
                    'model' => $provider['model'],
                    'status' => $statusCode,
                    'message' => $this->mapDeepSeekErrorMessage($statusCode, $body['error']['message'] ?? ''),
                    'retryable' => $this->isRetryableProviderError($statusCode),
                ];
            }

            $answer = trim((string) ($body['choices'][0]['message']['content'] ?? ''));
            if ($answer === '') {
                return [
                    'ok' => false,
                    'provider' => 'deepseek',
                    'model' => $provider['model'],
                    'status' => 502,
                    'message' => 'DeepSeek tidak mengembalikan jawaban teks yang bisa dibaca.',
                    'retryable' => true,
                ];
            }

            return [
                'ok' => true,
                'provider' => 'deepseek',
                'model' => $provider['model'],
                'answer' => $answer,
                'status' => 200,
                'message' => 'OK',
                'retryable' => false,
            ];
        } catch (\Throwable $e) {
            return [
                'ok' => false,
                'provider' => 'deepseek',
                'model' => $provider['model'],
                'status' => 502,
                'message' => 'Gagal menghubungi DeepSeek: ' . $e->getMessage(),
                'retryable' => true,
            ];
        }
    }

    private function requestOpenAi(array $provider, string $instructions, array $history, string $message): array
    {
        $payload = [
            'model' => $provider['model'],
            'instructions' => $instructions,
            'input' => array_merge($history, [[
                'role' => 'user',
                'content' => $message,
            ]]),
            'max_output_tokens' => 500,
        ];

        try {
            $client = Services::curlrequest(['timeout' => 45]);
            $response = $client->post('https://api.openai.com/v1/responses', [
                'http_errors' => false,
                'headers' => [
                    'Authorization' => 'Bearer ' . $provider['api_key'],
                    'Content-Type' => 'application/json',
                ],
                'json' => $payload,
            ]);

            $statusCode = $response->getStatusCode();
            $body = json_decode((string) $response->getBody(), true) ?? [];

            if ($statusCode >= 400) {
                return [
                    'ok' => false,
                    'provider' => 'openai',
                    'model' => $provider['model'],
                    'status' => $statusCode,
                    'message' => $this->mapOpenAiErrorMessage($statusCode, $body['error']['message'] ?? ''),
                    'retryable' => $this->isRetryableProviderError($statusCode),
                ];
            }

            $answer = trim((string) ($body['output_text'] ?? $this->extractOpenAiOutputText($body)));
            if ($answer === '') {
                return [
                    'ok' => false,
                    'provider' => 'openai',
                    'model' => $provider['model'],
                    'status' => 502,
                    'message' => 'OpenAI tidak mengembalikan jawaban teks yang bisa dibaca.',
                    'retryable' => true,
                ];
            }

            return [
                'ok' => true,
                'provider' => 'openai',
                'model' => $provider['model'],
                'answer' => $answer,
                'status' => 200,
                'message' => 'OK',
                'retryable' => false,
            ];
        } catch (\Throwable $e) {
            return [
                'ok' => false,
                'provider' => 'openai',
                'model' => $provider['model'],
                'status' => 502,
                'message' => 'Gagal menghubungi OpenAI: ' . $e->getMessage(),
                'retryable' => true,
            ];
        }
    }

    private function requestGemini(array $provider, string $instructions, array $history, string $message): array
    {
        $contents = [];

        foreach ($history as $item) {
            $contents[] = [
                'role' => $item['role'] === 'assistant' ? 'model' : 'user',
                'parts' => [[
                    'text' => $item['content'],
                ]],
            ];
        }

        $contents[] = [
            'role' => 'user',
            'parts' => [[
                'text' => $message,
            ]],
        ];

        $payload = [
            'systemInstruction' => [
                'parts' => [[
                    'text' => $instructions,
                ]],
            ],
            'contents' => $contents,
            'generationConfig' => [
                'maxOutputTokens' => 500,
            ],
        ];

        $url = 'https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($provider['model']) . ':generateContent';

        try {
            $client = Services::curlrequest(['timeout' => 45]);
            $response = $client->post($url, [
                'http_errors' => false,
                'headers' => [
                    'x-goog-api-key' => $provider['api_key'],
                    'Content-Type' => 'application/json',
                ],
                'json' => $payload,
            ]);

            $statusCode = $response->getStatusCode();
            $body = json_decode((string) $response->getBody(), true) ?? [];

            if ($statusCode >= 400) {
                return [
                    'ok' => false,
                    'provider' => 'gemini',
                    'model' => $provider['model'],
                    'status' => $statusCode,
                    'message' => $this->mapGeminiErrorMessage($statusCode, $body['error']['message'] ?? ''),
                    'retryable' => $this->isRetryableProviderError($statusCode),
                ];
            }

            $answer = $this->extractGeminiOutputText($body);
            if ($answer === '') {
                return [
                    'ok' => false,
                    'provider' => 'gemini',
                    'model' => $provider['model'],
                    'status' => 502,
                    'message' => 'Gemini tidak mengembalikan jawaban teks yang bisa dibaca.',
                    'retryable' => true,
                ];
            }

            return [
                'ok' => true,
                'provider' => 'gemini',
                'model' => $provider['model'],
                'answer' => $answer,
                'status' => 200,
                'message' => 'OK',
                'retryable' => false,
            ];
        } catch (\Throwable $e) {
            return [
                'ok' => false,
                'provider' => 'gemini',
                'model' => $provider['model'],
                'status' => 502,
                'message' => 'Gagal menghubungi Gemini: ' . $e->getMessage(),
                'retryable' => true,
            ];
        }
    }

    private function isRetryableProviderError(int $statusCode): bool
    {
        return in_array($statusCode, [401, 402, 403, 408, 409, 429], true) || $statusCode >= 500;
    }

    private function buildProviderFailureMessage(array $results): string
    {
        if ($results === []) {
            return 'Semua provider AI gagal, tetapi detail error tidak tersedia.';
        }

        if (count($results) === 1) {
            return $results[0]['message'];
        }

        $parts = [];
        foreach ($results as $result) {
            $parts[] = strtoupper($result['provider']) . ': ' . $result['message'];
        }

        return 'Semua provider AI gagal. ' . implode(' | ', $parts);
    }

    private function respondError(int $statusCode, string $message, array $extra = [])
    {
        return $this->respond(array_merge([
            'status' => $statusCode,
            'message' => $message,
        ], $extra), $statusCode);
    }

    private function mapOpenAiErrorMessage(int $statusCode, string $rawMessage): string
    {
        $message = strtolower($rawMessage);

        if ($statusCode === 429 && str_contains($message, 'exceeded your current quota')) {
            return 'Quota OpenAI habis atau billing project belum aktif. Isi billing/credits di akun OpenAI, atau biarkan sistem fallback ke Gemini jika GEMINI_API_KEY tersedia.';
        }

        if ($statusCode === 429 && str_contains($message, 'rate limit')) {
            return 'Permintaan ke OpenAI terlalu sering. Sistem akan mencoba provider cadangan jika tersedia.';
        }

        if ($statusCode === 401) {
            return 'API key OpenAI tidak valid, sudah dicabut, atau project API key tidak aktif.';
        }

        if ($statusCode >= 500) {
            return 'Server OpenAI sedang bermasalah. Sistem akan mencoba provider cadangan jika tersedia.';
        }

        return $rawMessage !== '' ? $rawMessage : 'Layanan OpenAI mengembalikan error.';
    }

    private function mapOllamaFreeApiErrorMessage(int $statusCode, string $rawMessage): string
    {
        if ($statusCode === 404) {
            return 'Node Ollama publik tidak punya model yang diminta.';
        }

        if ($statusCode === 429) {
            return 'Node Ollama publik sedang penuh atau membatasi request.';
        }

        if ($statusCode >= 500) {
            return 'Node Ollama publik sedang error atau offline.';
        }

        return $rawMessage !== '' ? $rawMessage : 'Provider OllamaFreeAPI mengembalikan error.';
    }

    private function mapDeepSeekErrorMessage(int $statusCode, string $rawMessage): string
    {
        $message = strtolower($rawMessage);

        if ($statusCode === 402) {
            return 'Saldo DeepSeek tidak cukup atau billing belum diisi.';
        }

        if ($statusCode === 429 && str_contains($message, 'insufficient')) {
            return 'Quota atau saldo DeepSeek habis.';
        }

        if ($statusCode === 429) {
            return 'Permintaan ke DeepSeek terlalu sering. Sistem akan mencoba provider cadangan jika tersedia.';
        }

        if ($statusCode === 401 || $statusCode === 403) {
            return 'API key DeepSeek tidak valid atau tidak punya akses.';
        }

        if ($statusCode === 404) {
            return 'Model DeepSeek tidak ditemukan atau endpoint tidak tersedia.';
        }

        if ($statusCode >= 500) {
            return 'Server DeepSeek sedang bermasalah. Sistem akan mencoba provider cadangan jika tersedia.';
        }

        return $rawMessage !== '' ? $rawMessage : 'Layanan DeepSeek mengembalikan error.';
    }

    private function mapGeminiErrorMessage(int $statusCode, string $rawMessage): string
    {
        $message = strtolower($rawMessage);

        if ($statusCode === 429 && str_contains($message, 'quota')) {
            return 'Quota Gemini habis atau billing project Gemini belum aktif.';
        }

        if ($statusCode === 429) {
            return 'Permintaan ke Gemini terlalu sering. Coba lagi beberapa saat lagi.';
        }

        if ($statusCode === 401 || $statusCode === 403) {
            return 'API key Gemini tidak valid, tidak aktif, atau tidak punya akses ke model ini.';
        }

        if ($statusCode === 404) {
            return 'Model Gemini tidak ditemukan atau tidak tersedia untuk project/region ini.';
        }

        if ($statusCode >= 500) {
            return 'Server Gemini sedang bermasalah. Coba lagi beberapa saat lagi.';
        }

        return $rawMessage !== '' ? $rawMessage : 'Layanan Gemini mengembalikan error.';
    }

    private function buildInstructions(array $snapshot, array $clientContext, string $messageMode = 'operational'): string
    {
        $lines = [
            'Anda adalah asisten AI operasional untuk kasir POS AmbaJoss.',
            'Jawab selalu dalam Bahasa Indonesia yang singkat, jelas, dan langsung bisa dipakai kasir.',
            'Prioritaskan bantuan yang mempercepat kasir: ringkasan pesanan, promo yang cocok, upsell, stok, dan metode pembayaran.',
            'Gunakan data yang tersedia di snapshot POS dan konteks halaman. Jika data tidak ada, bilang terus terang bahwa data belum tersedia.',
            'Jangan mengarang harga, stok, promo, pelanggan, atau total pembayaran.',
            'Jangan memberi salam pembuka, intro panjang, atau ucapan selamat datang kecuali pengguna memang menyapa.',
            'Jika diminta memberi saran, berikan alasan singkat yang operasional.',
            'Fokus ke tindakan praktis. Maksimal 5 bullet jika memakai daftar.',
            'Jika pertanyaan terkait pesanan aktif, jawab berdasarkan keranjang yang sedang aktif terlebih dahulu.',
            'Jangan menutup jawaban dengan pertanyaan lanjutan kecuali pengguna memang meminta rekomendasi lanjutan.',
            'Jika data voucher atau promo kosong, bilang tidak ada data aktif. Jangan menebak.',
            'Bila relevan, gunakan bullet list singkat.',
        ];

        if ($messageMode === 'casual') {
            $lines[] = 'Jika user hanya menyapa atau small talk ringan, balas natural seperti chat AI biasa dan abaikan data POS kecuali diminta.';
            $lines[] = 'Konteks halaman:';
            $lines[] = json_encode(['currentPage' => $clientContext['currentPage'] ?? null], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);

            return implode("\n", $lines);
        }

        $lines[] = 'Snapshot POS:';
        $lines[] = json_encode($snapshot, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        $lines[] = 'Konteks halaman:';
        $lines[] = json_encode($clientContext, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);

        return implode("\n", $lines);
    }

    private function buildOllamaFreeApiPrompt(string $instructions, array $history, string $message, string $messageMode): string
    {
        if ($messageMode === 'casual') {
            $parts = [
                'Anda adalah AI assistant yang natural dan ramah untuk aplikasi kasir POS.',
                'Jika user hanya menyapa seperti "halo", balas seperti chat AI biasa, singkat, natural, dan jangan membawa konteks obrolan sebelumnya.',
                'Jangan bahas stok, omzet, promo, atau data POS kecuali user memintanya.',
                '',
                'Riwayat percakapan:',
            ];
        } else {
            $compactContext = $this->buildCompactOperationalContext();
            $parts = [
                'Anda adalah AI kasir POS AmbaJoss.',
                'Tugas utama: jawab pertanyaan USER TERAKHIR dengan singkat, relevan, dan natural dalam Bahasa Indonesia.',
                'Aturan:',
                '- Fokus ke pertanyaan user, bukan ke seluruh data POS.',
                '- Gunakan data POS hanya jika memang relevan dengan pertanyaan.',
                '- Jika user menanyakan hal umum, jawab secara umum dan praktis. Jangan tiba-tiba membahas stok, omzet, atau promo jika tidak diminta.',
                '- Jangan bilang "data tidak tersedia" kecuali user benar-benar meminta data yang memang tidak ada.',
                '- Jangan beri salam pembuka panjang.',
                '- Jangan tutup dengan pertanyaan lanjutan kecuali memang membantu.',
                '',
                'Ringkasan POS singkat:',
                $compactContext,
                '',
                'Riwayat percakapan:',
            ];
        }

        foreach ($history as $item) {
            $speaker = $item['role'] === 'assistant' ? 'AI' : 'User';
            $parts[] = $speaker . ': ' . $item['content'];
        }

        $parts[] = 'User: ' . $message;
        $parts[] = 'AI:';

        return implode("\n", $parts);
    }

    private function buildCompactOperationalContext(): string
    {
        $snapshot = $this->buildOperationalSnapshot();

        $todaySummary = $snapshot['today_summary'] ?? [];
        $lowStock = array_slice($snapshot['low_stock'] ?? [], 0, 5);
        $discounts = array_slice($snapshot['active_discounts'] ?? [], 0, 3);
        $vouchers = array_slice($snapshot['active_vouchers'] ?? [], 0, 3);

        $lines = [];
        $lines[] = 'Tanggal: ' . ($todaySummary['date'] ?? date('Y-m-d'));
        $lines[] = 'Transaksi hari ini: ' . (string) ($todaySummary['total_transactions'] ?? 0);
        $lines[] = 'Omzet hari ini: ' . (string) ($todaySummary['omzet'] ?? 0);

        if ($lowStock !== []) {
            $items = array_map(
                static fn(array $item): string => ($item['product_name'] ?? 'Produk') . ' (' . ($item['stock'] ?? 0) . ')',
                $lowStock
            );
            $lines[] = 'Stok rendah: ' . implode(', ', $items);
        } else {
            $lines[] = 'Stok rendah: tidak ada data.';
        }

        if ($discounts !== []) {
            $items = array_map(
                static fn(array $item): string => ($item['name'] ?? 'Promo') . ' min belanja ' . ($item['min_purchase'] ?? 0),
                $discounts
            );
            $lines[] = 'Promo aktif: ' . implode(', ', $items);
        } else {
            $lines[] = 'Promo aktif: tidak ada data.';
        }

        if ($vouchers !== []) {
            $items = array_map(
                static fn(array $item): string => ($item['code'] ?? 'Voucher') . ' min belanja ' . ($item['min_purchase'] ?? 0),
                $vouchers
            );
            $lines[] = 'Voucher aktif: ' . implode(', ', $items);
        } else {
            $lines[] = 'Voucher aktif: tidak ada data.';
        }

        return implode("\n", $lines);
    }

    private function normalizeHistory($history): array
    {
        if (!is_array($history)) {
            return [];
        }

        $normalized = [];

        foreach (array_slice($history, -8) as $item) {
            if (!is_array($item)) {
                continue;
            }

            $role = $item['role'] ?? 'user';
            $content = trim((string) ($item['content'] ?? ''));

            if (!in_array($role, ['user', 'assistant'], true) || $content === '') {
                continue;
            }

            $normalized[] = [
                'role' => $role,
                'content' => substr($content, 0, 1500),
            ];
        }

        return $normalized;
    }

    private function pruneValue($value, int $depth = 0)
    {
        if ($depth >= 4) {
            if (is_scalar($value) || $value === null) {
                return $value;
            }

            return null;
        }

        if (is_array($value)) {
            $normalized = [];
            $count = 0;

            foreach ($value as $key => $item) {
                if ($count >= 12) {
                    break;
                }

                $normalized[$key] = $this->pruneValue($item, $depth + 1);
                $count++;
            }

            return $normalized;
        }

        if (is_string($value)) {
            return substr($value, 0, 800);
        }

        if (is_scalar($value) || $value === null) {
            return $value;
        }

        return (string) $value;
    }

    private function buildOperationalSnapshot(): array
    {
        $db = Database::connect();
        $today = date('Y-m-d');

        $snapshot = [
            'generated_at' => date('c'),
        ];

        if ($this->tableExists($db, 'settings')) {
            $settingsRows = $db->table('settings')->get()->getResultArray();
            $settings = [];

            foreach ($settingsRows as $row) {
                $settings[$row['setting_key']] = $row['setting_value'];
            }

            $snapshot['store'] = [
                'shop_name' => $settings['shop_name'] ?? 'AmbaJoss',
                'tax_percentage' => $settings['tax_percentage'] ?? '0',
                'payment_methods' => $settings['payment_methods'] ?? 'Cash',
            ];
        }

        if ($this->tableExists($db, 'transactions')) {
            $summary = $db->query(
                'SELECT COUNT(id) AS total_transactions, COALESCE(SUM(grand_total), 0) AS omzet FROM transactions WHERE DATE(created_at) = ?',
                [$today]
            )->getRowArray();

            $snapshot['today_summary'] = [
                'date' => $today,
                'total_transactions' => (int) ($summary['total_transactions'] ?? 0),
                'omzet' => (float) ($summary['omzet'] ?? 0),
            ];

            $recentTransactions = $db->table('transactions')
                ->select('receipt_no, grand_total, payment_method, created_at')
                ->orderBy('id', 'DESC')
                ->limit(5)
                ->get()
                ->getResultArray();

            $snapshot['recent_transactions'] = $recentTransactions;
        }

        if ($this->tableExists($db, 'products')) {
            $productBuilder = $db->table('products p')
                ->select('p.product_name, p.price_sell, p.stock');

            if ($this->tableExists($db, 'categories')) {
                $productBuilder->select('c.category_name');
                $productBuilder->join('categories c', 'c.id = p.category_id', 'left');
            }

            $snapshot['low_stock'] = $productBuilder
                ->orderBy('p.stock', 'ASC')
                ->limit(8)
                ->get()
                ->getResultArray();

            $snapshot['catalog_highlights'] = $db->table('products')
                ->select('product_name, price_sell, stock')
                ->orderBy('stock', 'DESC')
                ->limit(10)
                ->get()
                ->getResultArray();
        }

        if ($this->tableExists($db, 'transaction_details') && $this->tableExists($db, 'transactions')) {
            $snapshot['best_sellers_today'] = $db->query(
                'SELECT td.product_name, SUM(td.qty) AS total_qty, COALESCE(SUM(td.subtotal), 0) AS omzet
                 FROM transaction_details td
                 JOIN transactions t ON t.id = td.transaction_id
                 WHERE DATE(t.created_at) = ?
                 GROUP BY td.product_name
                 ORDER BY total_qty DESC
                 LIMIT 5',
                [$today]
            )->getResultArray();
        }

        if ($this->tableExists($db, 'discounts')) {
            $snapshot['active_discounts'] = $db->table('discounts')
                ->select('name, type, value, min_purchase, start_date, end_date')
                ->where('status', 'active')
                ->groupStart()
                    ->where('start_date IS NULL')
                    ->orWhere('start_date <=', $today)
                ->groupEnd()
                ->groupStart()
                    ->where('end_date IS NULL')
                    ->orWhere('end_date >=', $today)
                ->groupEnd()
                ->orderBy('min_purchase', 'DESC')
                ->limit(6)
                ->get()
                ->getResultArray();
        }

        if ($this->tableExists($db, 'vouchers')) {
            $snapshot['active_vouchers'] = $db->table('vouchers')
                ->select('code, discount_type, discount_value, min_purchase, valid_until')
                ->where('status', 'active')
                ->where('valid_until >=', $today)
                ->orderBy('valid_until', 'ASC')
                ->limit(6)
                ->get()
                ->getResultArray();
        }

        return $snapshot;
    }

    private function detectMessageMode(string $message): string
    {
        $text = strtolower(trim($message));
        $simpleGreetings = [
            'halo', 'hai', 'hi', 'hello', 'pagi', 'siang', 'sore', 'malam',
            'halo ai', 'hai ai', 'hi ai', 'tes', 'test',
        ];

        if (in_array($text, $simpleGreetings, true)) {
            return 'casual';
        }

        if (preg_match('/^(halo|hai|hi|hello)\b/u', $text) === 1 && mb_strlen($text) <= 40) {
            return 'casual';
        }

        return 'operational';
    }

    private function getUsageMeta(array $json): array
    {
        $db = Database::connect();
        $this->ensureUsageTable($db);

        $today = date('Y-m-d');
        $userId = isset($json['context']['cashier']['id']) ? (int) $json['context']['cashier']['id'] : null;
        $role = strtolower((string) ($json['context']['cashier']['role'] ?? 'kasir'));
        $ipAddress = (string) $this->request->getIPAddress();
        $userKey = $userId ? 'user:' . $userId : 'ip:' . $ipAddress;
        $limit = $role === 'admin' ? null : self::CASHIER_DAILY_LIMIT;

        $row = $db->table('ai_chat_usage')
            ->select('total_requests')
            ->where('usage_date', $today)
            ->where('user_key', $userKey)
            ->get()
            ->getRowArray();

        $used = (int) ($row['total_requests'] ?? 0);

        return [
            'date' => $today,
            'limit' => $limit,
            'used' => $used,
            'remaining' => $limit === null ? null : max(0, $limit - $used),
            'user_id' => $userId,
            'role' => $role,
            'user_key' => $userKey,
            'ip_address' => $ipAddress,
        ];
    }

    private function incrementUsage(array $usageMeta): array
    {
        $db = Database::connect();
        $this->ensureUsageTable($db);

        $now = date('Y-m-d H:i:s');

        $db->query(
            'INSERT INTO ai_chat_usage (usage_date, user_key, user_id, ip_address, total_requests, created_at, updated_at)
             VALUES (?, ?, ?, ?, 1, ?, ?)
             ON DUPLICATE KEY UPDATE total_requests = total_requests + 1, updated_at = VALUES(updated_at)',
            [
                $usageMeta['date'],
                $usageMeta['user_key'],
                $usageMeta['user_id'],
                $usageMeta['ip_address'],
                $now,
                $now,
            ]
        );

        $usageMeta['used']++;
        $usageMeta['remaining'] = $usageMeta['limit'] === null ? null : max(0, $usageMeta['limit'] - $usageMeta['used']);

        return $usageMeta;
    }

    private function ensureUsageTable($db): void
    {
        if ($this->tableExists($db, 'ai_chat_usage')) {
            return;
        }

        $forge = Database::forge();
        $forge->addField([
            'id' => [
                'type' => 'INT',
                'constraint' => 11,
                'unsigned' => true,
                'auto_increment' => true,
            ],
            'usage_date' => [
                'type' => 'DATE',
            ],
            'user_key' => [
                'type' => 'VARCHAR',
                'constraint' => 120,
            ],
            'user_id' => [
                'type' => 'INT',
                'constraint' => 11,
                'null' => true,
            ],
            'ip_address' => [
                'type' => 'VARCHAR',
                'constraint' => 64,
                'null' => true,
            ],
            'total_requests' => [
                'type' => 'INT',
                'constraint' => 11,
                'default' => 0,
            ],
            'created_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'updated_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
        ]);
        $forge->addKey('id', true);
        $forge->addUniqueKey(['usage_date', 'user_key'], 'uniq_ai_chat_usage');
        $forge->createTable('ai_chat_usage', true);
    }

    private function getOllamaFreeApiServers(string $model): array
    {
        $jsonDir = APPPATH . 'ThirdParty/ollamafreeapi/ollama_json';
        if (!is_dir($jsonDir)) {
            return [];
        }

        $servers = [];

        foreach (glob($jsonDir . '/*.json') ?: [] as $jsonFile) {
            $data = json_decode((string) file_get_contents($jsonFile), true);
            if (!is_array($data)) {
                continue;
            }

            if (isset($data['props']['pageProps']['models']) && is_array($data['props']['pageProps']['models'])) {
                $models = $data['props']['pageProps']['models'];
            } elseif (isset($data['models']) && is_array($data['models'])) {
                $models = $data['models'];
            } else {
                $models = array_is_list($data) ? $data : [];
            }

            foreach ($models as $item) {
                if (!is_array($item)) {
                    continue;
                }

                $modelName = $item['model_name'] ?? $item['model'] ?? $item['name'] ?? null;
                if ($modelName !== $model) {
                    continue;
                }

                $servers[] = $item;
            }
        }

        return $servers;
    }

    private function extractOpenAiOutputText(array $body): string
    {
        if (!isset($body['output']) || !is_array($body['output'])) {
            return '';
        }

        $parts = [];

        foreach ($body['output'] as $outputItem) {
            if (($outputItem['type'] ?? '') !== 'message' || !isset($outputItem['content']) || !is_array($outputItem['content'])) {
                continue;
            }

            foreach ($outputItem['content'] as $contentItem) {
                if (isset($contentItem['text']) && is_string($contentItem['text'])) {
                    $parts[] = $contentItem['text'];
                }
            }
        }

        return trim(implode("\n", $parts));
    }

    private function extractGeminiOutputText(array $body): string
    {
        if (!isset($body['candidates']) || !is_array($body['candidates'])) {
            return '';
        }

        $parts = [];

        foreach ($body['candidates'] as $candidate) {
            $candidateParts = $candidate['content']['parts'] ?? [];
            if (!is_array($candidateParts)) {
                continue;
            }

            foreach ($candidateParts as $part) {
                if (isset($part['text']) && is_string($part['text'])) {
                    $parts[] = $part['text'];
                }
            }
        }

        return trim(implode("\n", $parts));
    }

    private function tableExists($db, string $table): bool
    {
        try {
            return $db->tableExists($table);
        } catch (\Throwable $e) {
            return false;
        }
    }
}
