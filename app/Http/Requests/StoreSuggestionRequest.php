<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSuggestionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'title' => is_string($this->input('title')) ? trim($this->input('title')) : $this->input('title'),
            'reason' => is_string($this->input('reason')) ? trim($this->input('reason')) : $this->input('reason'),
        ]);
    }

    public function rules(): array
    {
        return [
            'title' => [
                'required',
                'string',
                static function (string $attribute, mixed $value, \Closure $fail): void {
                    $length = preg_match_all('/\\X/u', $value);
                    if ($length === false || $length > 100) {
                        $fail('Judul usulan maksimal 100 karakter.');
                    }
                },
            ],
            'type' => ['required', 'string', Rule::in(['Anime', 'Drama', 'Manga', 'Light Novel'])],
            'reason' => [
                'required',
                'string',
                static function (string $attribute, mixed $value, \Closure $fail): void {
                    $length = preg_match_all('/\\X/u', $value);
                    if ($length === false || $length > 200) {
                        $fail('Alasan pengusulan maksimal 200 karakter.');
                    }
                },
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Judul usulan wajib diisi.',
            'type.required' => 'Jenis media wajib dipilih.',
            'type.in' => 'Jenis media harus Anime, Drama, Manga, atau Light Novel.',
            'reason.required' => 'Alasan pengusulan wajib diisi.',
        ];
    }
}
