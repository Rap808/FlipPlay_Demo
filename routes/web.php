<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/login', fn () => view('welcome'));
Route::get('/register', fn () => view('welcome'));
Route::get('/creator', fn () => view('welcome'));

Route::get('/suggestions', fn () => view('welcome'));
