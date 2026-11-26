<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AddToCollectionRequest;
use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class UserCollectionController extends Controller
{
    /**
     * GET /api/users/{user}/collection
     * Menampilkan profil pengguna beserta daftar koleksi media miliknya.
     */
    public function index(User $user): JsonResponse
    {
        $user->load('media');

        return response()->json([
            'status' => 'success',
            'message' => "Koleksi media milik {$user->name} berhasil diambil.",
            'data' => new UserResource($user),
        ]);
    }

    /**
     * POST /api/users/{user}/collection
     * Menambahkan media ke koleksi pribadi pengguna (gagal jika sudah ada).
     */
    public function store(AddToCollectionRequest $request, User $user): JsonResponse
    {
        $mediaId = (int) $request->validated()['media_id'];
        $media = Media::findOrFail($mediaId);

        // Mencegah duplikasi media yang sama pada koleksi pengguna yang sama
        if ($user->media()->where('media_id', $media->id)->exists()) {
            return response()->json([
                'status' => 'error',
                'message' => "Media '{$media->title}' sudah ada di koleksi {$user->name}.",
            ], 409);
        }

        $user->media()->attach($media->id);
        $user->load('media');

        return response()->json([
            'status' => 'success',
            'message' => "'{$media->title}' berhasil ditambahkan ke koleksi {$user->name}.",
            'data' => new UserResource($user),
        ], 201);
    }

    /**
     * DELETE /api/users/{user}/collection/{media}
     * Menghapus media tertentu dari koleksi pribadi pengguna.
     */
    public function destroy(User $user, Media $media): JsonResponse
    {
        if (!$user->media()->where('media_id', $media->id)->exists()) {
            return response()->json([
                'status' => 'error',
                'message' => "Media '{$media->title}' tidak ditemukan di dalam koleksi {$user->name}.",
            ], 404);
        }

        $user->media()->detach($media->id);

        return response()->json([
            'status' => 'success',
            'message' => "'{$media->title}' berhasil dihapus dari koleksi {$user->name}.",
        ]);
    }
}
