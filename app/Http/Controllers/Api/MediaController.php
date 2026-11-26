<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MediaController extends Controller
{
    /**
     * GET /api/media
     * Menampilkan daftar media, mendukung filter pencarian judul (?search= atau ?title=).
     */
    public function index(Request $request): JsonResponse
    {
        $query = Media::query();

        $keyword = $request->query('search') ?? $request->query('title');
        if (!empty($keyword)) {
            $query->where('title', 'like', '%' . $keyword . '%');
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

    /**
     * POST /api/media
     * Menambahkan media baru ke dalam sistem.
     */
    public function store(StoreMediaRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['code'] = strtoupper($data['code']);

        $media = Media::create($data);

        return response()->json([
            'status' => 'success',
            'message' => 'Media berhasil ditambahkan ke library.',
            'data' => new MediaResource($media),
        ], 201);
    }

    /**
     * GET /api/media/{media}
     * Menampilkan detail satu media beserta pengguna yang menyimpannya di koleksi.
     */
    public function show(Media $media): JsonResponse
    {
        $media->load('users');

        return response()->json([
            'status' => 'success',
            'message' => 'Detail media berhasil diambil.',
            'data' => new MediaResource($media),
        ]);
    }

    /**
     * PATCH /api/media/{media}
     * Memperbarui data media yang sudah ada.
     */
    public function update(UpdateMediaRequest $request, Media $media): JsonResponse
    {
        $data = $request->validated();
        if (isset($data['code'])) {
            $data['code'] = strtoupper($data['code']);
        }

        $media->update($data);

        return response()->json([
            'status' => 'success',
            'message' => 'Data media berhasil diperbarui.',
            'data' => new MediaResource($media),
        ]);
    }

    /**
     * DELETE /api/media/{media}
     * Menghapus media dari sistem.
     */
    public function destroy(Media $media): JsonResponse
    {
        $media->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Media berhasil dihapus dari library.',
        ]);
    }
}
