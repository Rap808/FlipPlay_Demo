<?php

use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\UserCollectionController;
use Illuminate\Support\Facades\Route;

// Memastikan parameter route adalah {media}, bukan {medium}
Route::apiResource('media', MediaController::class)->parameters([
    'media' => 'media',
]);

Route::prefix('users/{user}')->group(function () {
    Route::get('collection', [UserCollectionController::class, 'index'])->name('users.collection.index');
    Route::post('collection', [UserCollectionController::class, 'store'])->name('users.collection.store');
    Route::delete('collection/{media}', [UserCollectionController::class, 'destroy'])->name('users.collection.destroy');
});
