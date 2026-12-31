<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\SuggestionController;
use App\Http\Controllers\Api\UserCollectionController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);

    Route::middleware('auth:api')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
    });
});

Route::get('media', [MediaController::class, 'index']);
Route::get('media/{media}', [MediaController::class, 'show']);

Route::middleware(['auth:api', 'role:creator'])->group(function () {
    Route::post('media', [MediaController::class, 'store']);
    Route::match(['put', 'patch'], 'media/{media}', [MediaController::class, 'update']);
    Route::delete('media/{media}', [MediaController::class, 'destroy']);
});

Route::middleware('auth:api')->prefix('users/{user}')->group(function () {
    Route::get('collection', [UserCollectionController::class, 'index'])->name('users.collection.index');
    Route::post('collection', [UserCollectionController::class, 'store'])->name('users.collection.store');
    Route::delete('collection/{media}', [UserCollectionController::class, 'destroy'])->name('users.collection.destroy');
});

Route::middleware('auth:api')->prefix('suggestions')->group(function () {
    Route::get('/', [SuggestionController::class, 'index']);
    Route::post('/', [SuggestionController::class, 'store']);
    Route::delete('/{suggestion}', [SuggestionController::class, 'destroy']);
});
