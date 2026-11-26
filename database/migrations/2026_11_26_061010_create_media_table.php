<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->unique(); // Contoh: AN001, DR001, MG001, LN001
            $table->string('title')->unique();
            $table->enum('type', ['Anime', 'Drama', 'Manga', 'Light Novel']);
            $table->text('synopsis');

            $table->unsignedInteger('episodes')->nullable(); // Anime
            $table->string('studio')->nullable();            // Anime
            $table->unsignedInteger('seasons')->nullable();  // Drama
            $table->string('genre')->nullable();             // Drama
            $table->unsignedInteger('chapters')->nullable(); // Manga
            $table->unsignedInteger('volumes')->nullable();  // Light Novel
            $table->string('author')->nullable();            // Manga & Light Novel

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('media');
    }
};
