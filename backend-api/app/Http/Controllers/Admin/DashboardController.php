<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AdoptionStatus;
use App\Enums\PostStatus;
use App\Http\Controllers\Controller;
use App\Models\Adoption;
use App\Models\Post;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $pendingByType = Post::query()
            ->where('status', PostStatus::PendingApproval)
            ->toBase()
            ->selectRaw('type, count(*) as total')
            ->groupBy('type')
            ->pluck('total', 'type')
            ->map(fn ($total) => (int) $total);

        return response()->json([
            'pending_posts' => $pendingByType->sum(),
            'active_posts' => Post::query()->active()->count(),
            'users' => User::query()->whereNull('anonymized_at')->count(),
            'completed_adoptions' => Adoption::query()->where('status', AdoptionStatus::Completed)->count(),
            'pending_by_type' => $pendingByType->all(),
        ]);
    }
}
