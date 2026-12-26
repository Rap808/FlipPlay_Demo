<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $type = $this->input('type');

        return [
            'code' => ['required', 'string', 'max:20', 'unique:media,code'],
            'title' => ['required', 'string', 'max:255', 'unique:media,title'],
            'type' => ['required', Rule::in(['Anime', 'Drama', 'Manga', 'Light Novel'])],
            'synopsis' => ['required', 'string'],
            'thumbnail' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],

            'episodes' => [Rule::requiredIf($type === 'Anime'), 'nullable', 'integer', 'min:0'],
            'studio' => [Rule::requiredIf($type === 'Anime'), 'nullable', 'string', 'max:255'],

            'seasons' => [Rule::requiredIf($type === 'Drama'), 'nullable', 'integer', 'min:0'],
            'genre' => [Rule::requiredIf($type === 'Drama'), 'nullable', 'string', 'max:255'],

            'chapters' => [Rule::requiredIf($type === 'Manga'), 'nullable', 'integer', 'min:0'],
            'volumes' => [Rule::requiredIf($type === 'Light Novel'), 'nullable', 'integer', 'min:0'],
            'author' => [Rule::requiredIf(in_array($type, ['Manga', 'Light Novel'], true)), 'nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'code.required' => 'Kode media wajib diisi (contoh: AN003).',
            'code.unique' => 'Kode media sudah digunakan.',
            'title.required' => 'Judul media wajib diisi.',
            'title.unique' => 'Judul media sudah terdaftar di FlipPlay.',
            'type.in' => 'Kategori harus salah satu dari: Anime, Drama, Manga, atau Light Novel.',
            'synopsis.required' => 'Sinopsis wajib diisi.',
        ];
    }
}
