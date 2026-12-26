<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CreatorStudioTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_ignores_role_and_logout_revokes_the_jwt(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'New Member',
            'email' => 'member@example.test',
            'password' => 'password123',
            'role' => 'creator',
        ])->assertCreated()
            ->assertJsonPath('user.role', 'user');

        $token = $this->login('member@example.test', 'password123');

        $this->withToken($token)->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.role', 'user');

        $this->withToken($token)->postJson('/api/auth/logout')
            ->assertOk();

        $this->withToken($token)->getJson('/api/auth/me')
            ->assertUnauthorized();
    }

    public function test_media_reads_are_public_only_creators_can_change_media_and_thumbnails_are_public(): void
    {
        Storage::fake('public');

        $existingMedia = Media::create($this->mediaData([
            'code' => 'AN001',
            'title' => 'Existing title',
        ]));

        $this->getJson('/api/media')->assertOk();
        $this->getJson('/api/media/'.$existingMedia->id)->assertOk();
        $this->postJson('/api/media', $this->mediaData())->assertUnauthorized();

        $user = User::factory()->create();
        $userToken = $this->login($user->email);
        $this->withToken($userToken)->getJson('/api/media')->assertOk();
        $this->withToken($userToken)->postJson('/api/media', $this->mediaData())
            ->assertForbidden();

        $creator = User::factory()->create();
        $creator->forceFill(['role' => 'creator'])->save();
        $creatorToken = $this->login($creator->email);
        $this->withToken($creatorToken)->getJson('/api/media')->assertOk();

        $created = $this->withToken($creatorToken)->post('/api/media', array_merge(
            $this->mediaData(['code' => 'AN002', 'title' => 'Uploaded title']),
            ['thumbnail' => UploadedFile::fake()->image('cover.jpg')],
        ), ['Accept' => 'application/json'])
            ->assertCreated();

        $path = $created->json('data.thumbnail_path');
        $this->assertStringContainsString('/storage/media/', $created->json('data.thumbnail_url'));
        Storage::disk('public')->assertExists($path);

        $updated = $this->withToken($creatorToken)->post('/api/media/'.$existingMedia->id, [
            '_method' => 'PATCH',
            'title' => 'Updated title',
            'thumbnail' => UploadedFile::fake()->image('updated.png'),
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.title', 'Updated title');

        $updatedPath = $updated->json('data.thumbnail_path');
        Storage::disk('public')->assertExists($updatedPath);

        $this->withToken($creatorToken)->deleteJson('/api/media/'.$existingMedia->id)
            ->assertOk();
        Storage::disk('public')->assertMissing($updatedPath);
    }

    public function test_creator_thumbnail_upload_rejects_non_images(): void
    {
        Storage::fake('public');

        $creator = User::factory()->create();
        $creator->forceFill(['role' => 'creator'])->save();
        $token = $this->login($creator->email);

        $this->withToken($token)->post('/api/media', array_merge(
            $this->mediaData(),
            ['thumbnail' => UploadedFile::fake()->create('payload.txt', 1, 'text/plain')],
        ), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('thumbnail');

        $this->withToken($token)->post('/api/media', array_merge(
            $this->mediaData(),
            ['thumbnail' => UploadedFile::fake()->image('oversized.jpg')->size(10241)],
        ), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('thumbnail');
    }

    public function test_collection_routes_are_authenticated_and_scoped_to_the_owner(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();

        $this->getJson('/api/users/'.$owner->id.'/collection')
            ->assertUnauthorized();

        $token = $this->login($owner->email);
        $this->withToken($token)->getJson('/api/users/'.$owner->id.'/collection')
            ->assertOk();

        $this->withToken($token)->getJson('/api/users/'.$otherUser->id.'/collection')
            ->assertForbidden();
    }

    private function login(string $email, string $password = 'password'): string
    {
        return $this->postJson('/api/auth/login', [
            'email' => $email,
            'password' => $password,
        ])->assertOk()->json('token');
    }

    private function mediaData(array $overrides = []): array
    {
        return array_merge([
            'code' => 'AN100',
            'title' => 'Test media',
            'type' => 'Anime',
            'synopsis' => 'A test synopsis.',
            'episodes' => 12,
            'studio' => 'Test Studio',
        ], $overrides);
    }
}
