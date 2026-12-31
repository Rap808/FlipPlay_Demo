<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreSuggestionRequest;
use App\Http\Resources\SuggestionResource;
use App\Models\Media;
use App\Models\Suggestion;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class SuggestionController extends Controller
{
    private const MAX_SUGGESTIONS_PER_USER = 3;

    public function index(): JsonResponse
    {
        $user = auth('api')->user();
        $usedCount = $user->suggestions()->withTrashed()->count();
        $suggestions = $user->suggestions()->latest()->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Daftar usulan berhasil diambil.',
            'quota' => $this->quotaPayload($usedCount),
            'data' => SuggestionResource::collection($suggestions),
        ]);
    }

    public function store(StoreSuggestionRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $user = auth('api')->user();

        $result = DB::transaction(function () use ($user, $validated): array {
            // Lock the user row so simultaneous requests cannot exceed the quota.
            $lockedUser = User::query()
                ->whereKey($user->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $catalogAlreadyContainsTitle = Media::query()
                ->whereRaw('LOWER(title) = LOWER(?)', [$validated['title']])
                ->exists();

            if ($catalogAlreadyContainsTitle) {
                return ['error' => 'duplicate'];
            }

            $usedCount = $lockedUser->suggestions()->withTrashed()->count();
            if ($usedCount >= self::MAX_SUGGESTIONS_PER_USER) {
                return ['error' => 'limit', 'used' => $usedCount];
            }

            $suggestion = $lockedUser->suggestions()->create($validated);

            return [
                'suggestion' => $suggestion,
                'used' => $usedCount + 1,
            ];
        });

        if (($result['error'] ?? null) === 'duplicate') {
            return response()->json([
                'status' => 'error',
                'message' => 'Judul tersebut sudah tersedia di katalog FlipPlay.',
                'errors' => [
                    'title' => ['Judul tersebut sudah tersedia di katalog FlipPlay.'],
                ],
            ], 422);
        }

        if (($result['error'] ?? null) === 'limit') {
            return response()->json([
                'status' => 'error',
                'message' => 'Batas maksimal 3 usulan per pengguna sudah tercapai.',
                'errors' => [
                    'suggestions' => ['Anda sudah menggunakan seluruh kuota 3 usulan.'],
                ],
                'quota' => $this->quotaPayload($result['used']),
            ], 422);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Usulan judul berhasil dikirim.',
            'quota' => $this->quotaPayload($result['used']),
            'data' => new SuggestionResource($result['suggestion']),
        ], 201);
    }

    public function destroy(Suggestion $suggestion): JsonResponse
    {
        $user = auth('api')->user();

        // Return 404 rather than revealing that another user's suggestion exists.
        abort_unless((int) $suggestion->user_id === (int) $user->id, 404);

        $suggestion->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Usulan berhasil dihapus dari daftar Anda.',
        ]);
    }

    private function quotaPayload(int $usedCount): array
    {
        return [
            'used' => $usedCount,
            'limit' => self::MAX_SUGGESTIONS_PER_USER,
            'remaining' => max(0, self::MAX_SUGGESTIONS_PER_USER - $usedCount),
        ];
    }
}
