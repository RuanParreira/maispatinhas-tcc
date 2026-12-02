<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ModerationAction;
use App\Enums\PostStatus;
use App\Enums\PostType;
use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\ReviewPostResource;
use App\Http\Resources\PostResource;
use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ModerationController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate(['type' => ['sometimes', Rule::enum(PostType::class)]]);

        $posts = Post::query()
            ->where('status', PostStatus::PendingApproval)
            ->when(isset($filters['type']), fn ($query) => $query->where('type', $filters['type']))
            ->with(['animal', 'municipality', 'cover', 'user'])
            ->oldest()
            ->orderBy('id')
            ->paginate(12)
            ->withQueryString();

        return PostResource::collection($posts);
    }

    public function show(Post $post): ReviewPostResource
    {
        abort_unless($post->status === PostStatus::PendingApproval, 404);

        return new ReviewPostResource($post->load(['animal', 'municipality', 'files', 'user']));
    }

    public function store(Request $request, Post $post): Response
    {
        $data = $request->validate([
            'action' => ['required', Rule::enum(ModerationAction::class)],
            'reason' => ['required_if:action,rejection', 'nullable', 'string', 'max:1000'],
            'moderation_revision' => ['present', 'nullable', 'uuid'],
        ], [
            'reason.required_if' => 'Informe por que o anúncio foi rejeitado.',
            'reason.max' => 'O motivo deve ter até 1.000 caracteres.',
        ]);

        DB::transaction(function () use ($request, $post, $data) {
            $post = Post::query()->lockForUpdate()->findOrFail($post->id);
            abort_unless($post->status === PostStatus::PendingApproval, 409, 'Este anúncio já saiu da fila de moderação.');
            abort_unless($post->moderation_revision === $data['moderation_revision'], 409, 'O anúncio foi alterado. Revise a versão atual antes de decidir.');

            $action = ModerationAction::from($data['action']);
            $approved = $action === ModerationAction::Approval;
            $date = $approved ? now() : null;
            $moderatorId = $request->user()->id;

            $post->status = $approved ? PostStatus::Active : PostStatus::Rejected;
            $post->approved_by = $approved ? $moderatorId : null;
            $post->approved_at = $date;
            $post->published_at = $date;
            $post->save();

            $post->moderations()->create([
                'moderator_id' => $moderatorId,
                'action' => $action,
                'reason' => $approved ? null : $data['reason'],
            ]);
        });

        return response()->noContent();
    }
}
