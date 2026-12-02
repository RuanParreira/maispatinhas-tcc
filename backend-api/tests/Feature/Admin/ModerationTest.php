<?php

use App\Enums\ModerationAction;
use App\Enums\PostStatus;
use App\Enums\UserStatus;
use App\Models\Adoption;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withHeader('Referer', config('app.frontend_url'));
    $this->admin = User::factory()->admin()->create();
    $this->post = Post::factory()->pendingApproval()->create();
    $this->reviewUrl = "/api/admin/posts/{$this->post->id}";
});

it('restricts administrative data and decisions to active administrators', function () {
    $decision = ['action' => 'approval', 'moderation_revision' => null];

    $this->getJson('/api/admin/dashboard')->assertUnauthorized();
    $this->postJson("{$this->reviewUrl}/moderation", $decision)->assertUnauthorized();

    $this->actingAs($this->post->user);
    $this->getJson('/api/admin/dashboard')->assertForbidden();
    $this->getJson('/api/admin/posts')->assertForbidden();
    $this->getJson($this->reviewUrl)->assertForbidden();
    $this->postJson("{$this->reviewUrl}/moderation", $decision)->assertForbidden();

    $this->admin->forceFill(['status' => UserStatus::Suspended])->save();
    $this->actingAs($this->admin)->getJson('/api/admin/dashboard')->assertForbidden();
    expect($this->post->fresh()->status)->toBe(PostStatus::PendingApproval);
});

it('shows only pending posts in the queue and returns dashboard counts', function () {
    $lost = Post::factory()->lost()->pendingApproval()->create(['created_at' => now()->subDay()]);
    $active = Post::factory()->active()->create(['approved_by' => $this->admin->id]);
    Adoption::factory()->completed()->for($active)->create();
    User::factory()->create(['anonymized_at' => now()]);

    $this->actingAs($this->admin)->getJson('/api/admin/dashboard')
        ->assertOk()
        ->assertJsonPath('pending_posts', 2)
        ->assertJsonPath('active_posts', 1)
        ->assertJsonPath('users', 5)
        ->assertJsonPath('completed_adoptions', 1)
        ->assertJsonPath('pending_by_type.lost', 1);

    $this->getJson('/api/admin/posts')->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.id', $lost->id)
        ->assertJsonPath('data.1.id', $this->post->id);

    $this->getJson('/api/admin/posts?type=lost')->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $lost->id);

    $this->getJson($this->reviewUrl)->assertOk()
        ->assertJsonPath('data.status', 'pending_approval')
        ->assertJsonPath('data.moderation_revision', null);
});

it('publishes a pending post and records one decision', function () {
    $this->freezeSecond();
    $decision = ['action' => 'approval', 'moderation_revision' => null];

    $this->getJson('/api/posts')->assertJsonCount(0, 'data');
    $this->actingAs($this->admin)->postJson("{$this->reviewUrl}/moderation", $decision)->assertNoContent();

    $post = $this->post->fresh();
    expect($post->status)->toBe(PostStatus::Active)
        ->and($post->approved_by)->toBe($this->admin->id)
        ->and($post->approved_at->equalTo(now()))->toBeTrue()
        ->and($post->published_at->equalTo(now()))->toBeTrue();
    expect($post->moderations()->sole()->action)->toBe(ModerationAction::Approval);

    $this->getJson('/api/posts')->assertJsonPath('data.0.id', $post->id);
    $this->getJson($this->reviewUrl)->assertNotFound();
    $this->postJson("{$this->reviewUrl}/moderation", $decision)->assertConflict();
    expect($post->moderations()->count())->toBe(1);
});

it('requires a rejection reason and shows it to the author', function () {
    $reason = 'Informe os cuidados que o animal precisa.';
    $decision = ['action' => 'rejection', 'moderation_revision' => null];

    $this->actingAs($this->admin)->postJson("{$this->reviewUrl}/moderation", $decision)
        ->assertUnprocessable()->assertJsonValidationErrors('reason');
    $this->postJson("{$this->reviewUrl}/moderation", $decision + ['reason' => $reason])->assertNoContent();

    $post = $this->post->fresh();
    expect($post->status)->toBe(PostStatus::Rejected)
        ->and($post->moderations()->sole()->reason)->toBe($reason);
    $this->actingAs($post->user)->getJson('/api/my-posts')
        ->assertJsonPath('data.0.rejection_reason', $reason);
    $this->getJson('/api/posts')->assertJsonCount(0, 'data');
});

it('rejects a decision based on a stale revision after an animal-only edit', function () {
    $this->freezeSecond();
    $revision = $this->actingAs($this->admin)->getJson($this->reviewUrl)->json('data.moderation_revision');

    $this->actingAs($this->post->user)->patchJson("/api/my-posts/{$this->post->id}", [
        'animal' => ['name' => 'Nome atualizado'],
    ])->assertOk();

    $decision = ['action' => 'approval', 'moderation_revision' => $revision];
    $this->actingAs($this->admin)->postJson("{$this->reviewUrl}/moderation", $decision)->assertConflict();
    expect($this->post->moderations()->exists())->toBeFalse();

    $review = $this->getJson($this->reviewUrl)->assertJsonPath('data.animal.name', 'Nome atualizado');
    $decision['moderation_revision'] = $review->json('data.moderation_revision');
    expect($decision['moderation_revision'])->not->toBe($revision);
    $this->postJson("{$this->reviewUrl}/moderation", $decision)->assertNoContent();
});
