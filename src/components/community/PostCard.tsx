import { Ban, ChevronDown, EyeOff, Globe, Heart, MessageCircle, Trash2, Users } from 'lucide-react'
import Link from '@/components/ui/Link'
import { COMMUNITY } from '@/config/community'
import { communityText as t } from '@/i18n/community'
import { formatWhen } from '@/modules/community/time'
import { deleteComment, deletePost, setBlock, setLike } from '@/server/community/actions'
import type { Post } from '@/server/community/posts'
import { ActionButton } from './ActionButton'
import { Avatar } from './Avatar'
import { ReportButton } from './ReportButton'
import { userText } from './styles'
import { CommentForm } from './TextForm'

type Props = { post: Post; me: string; timezone: string; open?: boolean }

export function PostCard({ post, me, timezone, open }: Props) {
  const mine = post.author_id === me
  const Audience = post.visibility === 'everyone' ? Globe : Users
  return (
    <article className="card flex flex-col gap-3 p-4 sm:p-5">
      <header className="flex items-center gap-3">
        <Avatar avatar={post.author.avatar} size={44} />
        <div className="flex min-w-0 flex-col leading-snug">
          <Link href={`/cong-dong/nguoi/${post.author.handle}`} className="rounded-md font-semibold [overflow-wrap:anywhere] hover:underline">
            {post.author.display_name}
          </Link>
          <span className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
            <Link href={`/cong-dong/bai/${post.id}`} className="rounded-md hover:underline">
              {formatWhen(post.created_at, timezone)}
            </Link>
            <span className="inline-flex items-center gap-1">
              <Audience aria-hidden="true" size={14} />
              {post.visibility === 'everyone' ? t.feed.everyone : t.feed.friends}
            </span>
          </span>
        </div>
      </header>
      {post.hidden_at && (
        <p className="flex items-start gap-2 rounded-btn bg-danger-soft p-3 font-medium text-danger">
          <EyeOff aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
          {t.feed.hidden}
        </p>
      )}
      <p className={`text-[1.0625rem] ${userText}`}>{post.body}</p>

      <div className="flex flex-wrap items-center gap-x-1 gap-y-2 border-t border-line pt-3">
        <ActionButton action={setLike.bind(null, post.id, !post.liked)} pressed={post.liked}>
          <Heart aria-hidden="true" size={17} fill={post.liked ? 'currentColor' : 'none'} />
          {post.liked ? t.feed.liked : t.feed.like}
        </ActionButton>
        <span className="mr-auto flex min-h-11 items-center px-2 text-sm text-muted">{t.feed.likes(post.likes)}</span>
        {mine ? (
          <ActionButton action={deletePost.bind(null, post.id)} confirm={t.feed.deletePost} quiet>
            <Trash2 aria-hidden="true" size={16} />
            {t.feed.delete}
          </ActionButton>
        ) : (
          <>
            <ReportButton kind="post" targetId={post.id} max={COMMUNITY.reasonMax} />
            <ActionButton action={setBlock.bind(null, post.author_id, true)} confirm={t.friends.blockAsk} quiet>
              <Ban aria-hidden="true" size={16} />
              {t.friends.block}
            </ActionButton>
          </>
        )}
      </div>

      <details open={open} className="group/comments">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-2.5 font-semibold text-en transition-colors hover:bg-raised [&::-webkit-details-marker]:hidden">
          <MessageCircle aria-hidden="true" size={18} />
          {t.feed.comments(post.comments.length)}
          <ChevronDown aria-hidden="true" size={16} className="transition-transform group-open/comments:rotate-180" />
        </summary>
        <div className="mt-2 flex flex-col gap-3">
          {post.comments.length > 0 && (
            <ul className="flex flex-col gap-3">
              {post.comments.map((comment) => (
                <li key={comment.id} className="flex items-start gap-2.5">
                  <Avatar avatar={comment.author.avatar} size={32} className="mt-1" />
                  <div className="min-w-0 flex-1">
                    <div className="rounded-2xl rounded-tl-md bg-raised px-3.5 py-2">
                      <p className="text-sm">
                        <Link href={`/cong-dong/nguoi/${comment.author.handle}`} className="rounded-md font-semibold [overflow-wrap:anywhere] hover:underline">
                          {comment.author.display_name}
                        </Link>{' '}
                        <span className="text-muted">{formatWhen(comment.created_at, timezone)}</span>
                      </p>
                      {comment.hidden_at && <p className="text-sm font-semibold text-danger">{t.feed.hiddenComment}</p>}
                      <p className={userText}>{comment.body}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {comment.author_id === me ? (
                        <ActionButton action={deleteComment.bind(null, comment.id)} confirm={t.feed.deleteComment} quiet>
                          <Trash2 aria-hidden="true" size={15} />
                          {t.feed.delete}
                        </ActionButton>
                      ) : (
                        <ReportButton kind="comment" targetId={comment.id} max={COMMUNITY.reasonMax} tiny />
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <CommentForm postId={post.id} max={COMMUNITY.commentMax} />
        </div>
      </details>
    </article>
  )
}
