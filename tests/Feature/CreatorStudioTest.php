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

    public function test_suggestions_require_authentication_and_are_scoped_to_the_owner(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();

        $this->getJson('/api/suggestions')->assertUnauthorized();
        $this->postJson('/api/suggestions', $this->suggestionData())->assertUnauthorized();

        $ownerToken = $this->login($owner->email);
        $created = $this->withToken($ownerToken)->postJson('/api/suggestions', $this->suggestionData([
            'title' => 'A Suggested Anime',
        ]))->assertCreated()
            ->assertJsonPath('quota.used', 1)
            ->assertJsonPath('quota.remaining', 2);

        $otherToken = $this->login($otherUser->email);
        $otherSuggestion = $this->withToken($otherToken)->postJson('/api/suggestions', $this->suggestionData([
            'title' => 'Another Suggested Title',
        ]))->assertCreated();

        $this->withToken($ownerToken)->getJson('/api/suggestions')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'A Suggested Anime');

        $this->withToken($ownerToken)->deleteJson('/api/suggestions/'.$otherSuggestion->json('data.id'))
            ->assertNotFound();

        $this->withToken($ownerToken)->deleteJson('/api/suggestions/'.$created->json('data.id'))
            ->assertOk();

        $this->withToken($ownerToken)->getJson('/api/suggestions')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('quota.used', 1);
    }

    public function test_suggestion_validation_enforces_required_fields_character_limits_and_media_types(): void
    {
        $user = User::factory()->create();
        $token = $this->login($user->email);

        $this->withToken($token)->postJson('/api/suggestions', [])->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'type', 'reason']);

        $this->withToken($token)->postJson('/api/suggestions', $this->suggestionData([
            'title' => str_repeat('T', 101),
        ]))->assertUnprocessable()->assertJsonValidationErrors('title');

        $this->withToken($token)->postJson('/api/suggestions', $this->suggestionData([
            'reason' => str_repeat('R', 201),
        ]))->assertUnprocessable()->assertJsonValidationErrors('reason');

        $this->withToken($token)->postJson('/api/suggestions', $this->suggestionData([
            'type' => 'Film',
        ]))->assertUnprocessable()->assertJsonValidationErrors('type');

        $this->withToken($token)->postJson('/api/suggestions', $this->suggestionData([
            'title' => str_repeat('T', 100),
            'reason' => str_repeat('R', 200),
        ]))->assertCreated();
    }

    public function test_suggestion_rejects_a_catalog_title_without_case_sensitivity(): void
    {
        Media::create($this->mediaData([
            'code' => 'AN001',
            'title' => 'Attack on Titan',
        ]));

        $user = User::factory()->create();
        $token = $this->login($user->email);

        $this->withToken($token)->postJson('/api/suggestions', $this->suggestionData([
            'title' => 'aTtAcK ON tItAn',
        ]))->assertUnprocessable()
            ->assertJsonValidationErrors('title');
    }

    public function test_suggestion_quota_is_three_and_deleting_does_not_restore_it(): void
    {
        $user = User::factory()->create();
        $token = $this->login($user->email);

        $first = $this->withToken($token)->postJson('/api/suggestions', $this->suggestionData([
            'title' => 'Suggestion One',
        ]))->assertCreated();
        $this->withToken($token)->postJson('/api/suggestions', $this->suggestionData([
            'title' => 'Suggestion Two',
        ]))->assertCreated();
        $this->withToken($token)->postJson('/api/suggestions', $this->suggestionData([
            'title' => 'Suggestion Three',
        ]))->assertCreated()->assertJsonPath('quota.remaining', 0);

        $this->withToken($token)->postJson('/api/suggestions', $this->suggestionData([
            'title' => 'Suggestion Four',
        ]))->assertUnprocessable()
            ->assertJsonPath('message', 'Batas maksimal 3 usulan per pengguna sudah tercapai.');

        $this->withToken($token)->deleteJson('/api/suggestions/'.$first->json('data.id'))->assertOk();

        $this->withToken($token)->postJson('/api/suggestions', $this->suggestionData([
            'title' => 'Suggestion After Delete',
        ]))->assertUnprocessable()
            ->assertJsonPath('quota.used', 3);
    }

    private function suggestionData(array $overrides = []): array
    {
        return array_merge([
            'title' => 'A Suggested Title',
            'type' => 'Anime',
            'reason' => 'This title would be a useful addition to the catalog.',
        ], $overrides);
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
