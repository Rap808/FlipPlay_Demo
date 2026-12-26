<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $mediaId = $this->route('media')?->id;

        return [
            'code' => ['sometimes', 'required', 'string', 'max:20', Rule::unique('media', 'code')->ignore($mediaId)],
            'title' => ['sometimes', 'required', 'string', 'max:255', Rule::unique('media', 'title')->ignore($mediaId)],
            'type' => ['sometimes', 'required', Rule::in(['Anime', 'Drama', 'Manga', 'Light Novel'])],
            'synopsis' => ['sometimes', 'required', 'string'],
            'episodes' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'studio' => ['sometimes', 'nullable', 'string', 'max:255'],
            'seasons' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'genre' => ['sometimes', 'nullable', 'string', 'max:255'],
            'chapters' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'volumes' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'author' => ['sometimes', 'nullable', 'string', 'max:255'],
            'thumbnail' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
        ];
    }
}
