<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\PostResource;
use Illuminate\Http\Request;

class ReviewPostResource extends PostResource
{
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'moderation_revision' => $this->moderation_revision,
        ];
    }
}
