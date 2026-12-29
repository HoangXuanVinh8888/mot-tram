import Link from 'next/link'
import { COMMUNITY } from '@/config/community'
import { communityText as t } from '@/i18n/community'
import { formatWhen } from '@/modules/community/time'
import { deleteComment, deletePost, setBlock, setLike } from '@/server/community/actions'
import type { Post } from '@/server/community/posts'
import { ActionButton } from './ActionButton'
import { ReportButton } from './ReportButton'
import { card, userText } from './styles'
import { CommentForm } from './TextForm'

type Props = { post: Post; me: string; timezone: string; open?: boolean }

export function PostCard({ post, me, timezone, open }: Props) {
  const mine = post.author_id === me
  return (
    <article className={`${card} flex flex-col gap-2`}>
      <header className="flex flex-wrap items-center gap-x-2">
        <span aria-hidden="true" className="text-2xl">
          {post.author.avatar}
        </span>
        <Link href={`/cong-dong/nguoi/${post.author.handle}`} className="link min-w-0 [overflow-wrap:anywhere]">
          {post.author.display_name}
        </Link>
        <span className="text-sm text-muted">
          <Link href={`/cong-dong/bai/${post.id}`} className="link !font-normal">
            {formatWhen(post.created_at, timezone)}
          </Link>
          {', '}
          {post.visibility === 'everyone' ? t.feed.everyone : t.feed.friends}
        </span>
      </header>
      {post.hidden_at && <p className="font-semibold text-danger">{t.feed.hidden}</p>}
      <p className={userText}>{post.body}</p>

      <div className="flex flex-wrap items-start gap-2">
        <ActionButton action={setLike.bind(null, post.id, !post.liked)} pressed={post.liked}>
          {post.liked ? t.feed.liked : t.feed.like}
        </ActionButton>
        <span className="flex min-h-11 items-center text-sm text-muted">{t.feed.likes(post.likes)}</span>
        {mine ? (
          <ActionButton action={deletePost.bind(null, post.id)} confirm={t.feed.deletePost}>
            {t.feed.delete}
          </ActionButton>
        ) : (
          <>
            <ReportButton kind="post" targetId={post.id} max={COMMUNITY.reasonMax} />
            <ActionButton action={setBlock.bind(null, post.author_id, true)} confirm={t.friends.blockAsk}>
              {t.friends.block}
            </ActionButton>
          </>
        )}
      </div>

      <details open={open}>
        <summary className="link cursor-pointer">{t.feed.comments(post.comments.length)}</summary>
        <div className="flex flex-col gap-3">
          {post.comments.length > 0 && (
            <ul className="flex flex-col gap-2">
              {post.comments.map((comment) => (
                <li key={comment.id} className="border-l border-line pl-3">
                  <p className="text-sm">
                    <Link href={`/cong-dong/nguoi/${comment.author.handle}`} className="link [overflow-wrap:anywhere]">
                      {comment.author.display_name}
                    </Link>{' '}
                    <span className="text-muted">{formatWhen(comment.created_at, timezone)}</span>
                  </p>
                  {comment.hidden_at && <p className="text-sm font-semibold text-danger">{t.feed.hiddenComment}</p>}
                  <p className={userText}>{comment.body}</p>
                  <div className="flex flex-wrap gap-2">
                    {comment.author_id === me ? (
                      <ActionButton action={deleteComment.bind(null, comment.id)} confirm={t.feed.deleteComment}>
                        {t.feed.delete}
                      </ActionButton>
                    ) : (
                      <ReportButton kind="comment" targetId={comment.id} max={COMMUNITY.reasonMax} />
                    )}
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
