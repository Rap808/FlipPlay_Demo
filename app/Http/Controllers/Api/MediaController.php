<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MediaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Media::query();

        $keyword = $request->query('search') ?? $request->query('title');
        if (! empty($keyword)) {
            $query->where('title', 'like', '%'.$keyword.'%');
        }

        if ($request->filled('type')) {
            $query->where('type', $request->query('type'));
        }

        $mediaList = $query->orderBy('id')->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Daftar media berhasil diambil.',
            'total' => $mediaList->count(),
            'data' => MediaResource::collection($mediaList),
        ]);
    }

    public function store(StoreMediaRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['code'] = strtoupper($data['code']);

        if ($request->hasFile('thumbnail')) {
            $data['thumbnail_path'] = $request->file('thumbnail')->store('media', 'public');
        }
        unset($data['thumbnail']);

        $media = Media::create($data);

        return response()->json([
            'status' => 'success',
            'message' => 'Media berhasil ditambahkan ke library.',
            'data' => new MediaResource($media),
        ], 201);
    }

    public function show(Media $media): JsonResponse
    {
        $media->load('users');

        return response()->json([
            'status' => 'success',
            'message' => 'Detail media berhasil diambil.',
            'data' => new MediaResource($media),
        ]);
    }

    public function update(UpdateMediaRequest $request, Media $media): JsonResponse
    {
        $data = $request->validated();
        if (isset($data['code'])) {
            $data['code'] = strtoupper($data['code']);
        }

        $oldThumbnailPath = $media->thumbnail_path;
        if ($request->hasFile('thumbnail')) {
            $data['thumbnail_path'] = $request->file('thumbnail')->store('media', 'public');
        }
        unset($data['thumbnail']);

        $media->update($data);

        if ($oldThumbnailPath && $media->thumbnail_path !== $oldThumbnailPath) {
            Storage::disk('public')->delete($oldThumbnailPath);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Data media berhasil diperbarui.',
            'data' => new MediaResource($media),
        ]);
    }

    public function destroy(Media $media): JsonResponse
    {
        $thumbnailPath = $media->thumbnail_path;
        $media->delete();

        if ($thumbnailPath) {
            Storage::disk('public')->delete($thumbnailPath);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Media berhasil dihapus dari library.',
        ]);
    }
}
