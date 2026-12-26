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
    public function index(User $user): JsonResponse
    {
        abort_unless(auth('api')->id() === $user->id, 403);

        $user->load('media');

        return response()->json([
            'status' => 'success',
            'message' => "Koleksi media milik {$user->name} berhasil diambil.",
            'data' => new UserResource($user),
        ]);
    }

    public function store(AddToCollectionRequest $request, User $user): JsonResponse
    {
        abort_unless(auth('api')->id() === $user->id, 403);

        $mediaId = (int) $request->validated()['media_id'];
        $media = Media::findOrFail($mediaId);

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

    public function destroy(User $user, Media $media): JsonResponse
    {
        abort_unless(auth('api')->id() === $user->id, 403);

        if (! $user->media()->where('media_id', $media->id)->exists()) {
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
