<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MediaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $specificDetails = match ($this->type) {
            'Anime' => [
                'episodes' => $this->episodes,
                'studio' => $this->studio,
            ],
            'Drama' => [
                'seasons' => $this->seasons,
                'genre' => $this->genre,
            ],
            'Manga' => [
                'chapters' => $this->chapters,
                'author' => $this->author,
            ],
            'Light Novel' => [
                'volumes' => $this->volumes,
                'author' => $this->author,
            ],
            default => [],
        };

        return array_merge([
            'id' => $this->id,
            'code' => $this->code,
            'title' => $this->title,
            'type' => $this->type,
            'synopsis' => $this->synopsis,
        ], $specificDetails, [
            'collected_by' => UserResource::collection($this->whenLoaded('users')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ]);
    }
}
