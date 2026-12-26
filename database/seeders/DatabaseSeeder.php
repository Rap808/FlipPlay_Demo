<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::create([
            'name' => 'Reyhan',
            'email' => 'reyhan@flipplay.test',
            'password' => Hash::make('password123'),
        ]);

        $user2 = User::create([
            'name' => 'Andi',
            'email' => 'andi@flipplay.test',
            'password' => Hash::make('password123'),
        ]);

        $user3 = User::create([
            'name' => 'Budi',
            'email' => 'budi@flipplay.test',
            'password' => Hash::make('password123'),
        ]);

        $sampleMedia = [
            [
                'code' => 'AN001',
                'title' => "Frieren: Beyond Journey's End",
                'type' => 'Anime',
                'synopsis' => 'Perjalanan seorang penyihir elf setelah kelompok pahlawan mengalahkan Raja Iblis.',
                'episodes' => 28,
                'studio' => 'Madhouse',
            ],
            [
                'code' => 'AN002',
                'title' => 'Jujutsu Kaisen',
                'type' => 'Anime',
                'synopsis' => 'Para penyihir bertarung melawan kutukan yang mengancam manusia.',
                'episodes' => 24,
                'studio' => 'MAPPA',
            ],
            [
                'code' => 'DR001',
                'title' => 'Lovely Runner',
                'type' => 'Drama',
                'synopsis' => 'Kisah romantis tentang kesempatan mengubah masa lalu dan menyelamatkan seseorang.',
                'seasons' => 1,
                'genre' => 'Romance',
            ],
            [
                'code' => 'DR002',
                'title' => 'Reply 1988',
                'type' => 'Drama',
                'synopsis' => 'Kehidupan lima keluarga dan persahabatan mereka di lingkungan Ssangmun-dong.',
                'seasons' => 1,
                'genre' => 'Slice of Life',
            ],
            [
                'code' => 'MG001',
                'title' => 'Blue Lock',
                'type' => 'Manga',
                'synopsis' => 'Para pemain sepak bola bersaing untuk menjadi striker terbaik Jepang.',
                'chapters' => 250,
                'author' => 'Muneyuki Kaneshiro',
            ],
            [
                'code' => 'MG002',
                'title' => 'Yotsuba&!',
                'type' => 'Manga',
                'synopsis' => 'Keseharian Yotsuba yang penuh rasa ingin tahu dan pengalaman baru.',
                'chapters' => 110,
                'author' => 'Kiyohiko Azuma',
            ],
            [
                'code' => 'LN001',
                'title' => 'Classroom of the Elite',
                'type' => 'Light Novel',
                'synopsis' => 'Siswa di sekolah elit menghadapi persaingan dan strategi antarkelas.',
                'volumes' => 11,
                'author' => 'Shogo Kinugasa',
            ],
            [
                'code' => 'LN002',
                'title' => 'Spice and Wolf',
                'type' => 'Light Novel',
                'synopsis' => 'Petualangan pedagang keliling bersama dewi serigala yang cerdas.',
                'volumes' => 17,
                'author' => 'Isuna Hasekura',
            ],
        ];

        foreach ($sampleMedia as $item) {
            Media::create($item);
        }

        $user->media()->attach(1);

        $this->call(CreatorSeeder::class);
    }
}
