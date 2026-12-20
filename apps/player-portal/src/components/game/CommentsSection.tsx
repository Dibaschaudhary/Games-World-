import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Reply } from 'lucide-react';
import { gamesApi } from '../../api/games';
import { useAuth } from '../../hooks/useAuth';

export function CommentsSection({ gameId }: { gameId: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [content, setContent] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [error, setError] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['comments', gameId],
    queryFn: () => gamesApi.getComments(gameId),
  });

  const postMutation = useMutation({
    mutationFn: (vars: { text: string; parentId?: string }) =>
      gamesApi.postComment(gameId, vars.text, vars.parentId),
    onSuccess: () => {
      setContent('');
      setReplyText('');
      setReplyTo(null);
      setError('');
      void queryClient.invalidateQueries({ queryKey: ['comments', gameId] });
    },
    onError: (err: Error) => setError(err.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    postMutation.mutate({ text: content.trim() });
  };

  const comments = data?.comments ?? [];

  return (
    <section className="space-y-5">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
        <MessageSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
        <span>Comments ({comments.length})</span>
      </h2>

      {user ? (
        <form onSubmit={handleSubmit} className="space-y-2">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={3}
            placeholder="Share a tip or review this game..."
            className="w-full p-3 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {error ? <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p> : null}
          <button
            type="submit"
            disabled={postMutation.isPending || !content.trim()}
            className="min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors"
          >
            {postMutation.isPending ? 'Posting...' : 'Post Comment'}
          </button>
        </form>
      ) : (
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400">
          <Link to="/auth" className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline">
            Sign in
          </Link>{' '}
          to join the conversation.
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-16 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-16 rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
      ) : comments.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          No comments yet. Be the first to leave feedback!
        </p>
      ) : (
        <div className="space-y-4">
          {comments.map((c) => (
            <div
              key={c.id}
              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {c.user.displayName || c.user.username}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {c.content}
                </p>
              </div>

              {c.replies.length > 0 ? (
                <div className="pl-4 border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2.5">
                  {c.replies.map((r) => (
                    <div key={r.id} className="space-y-0.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {r.user.displayName || r.user.username}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{new Date(r.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">{r.content}</p>
                    </div>
                  ))}
                </div>
              ) : null}

              {user ? (
                <div>
                  <button
                    type="button"
                    onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    <Reply className="w-3 h-3" />
                    <span>Reply</span>
                  </button>
                  {replyTo === c.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!replyText.trim()) return;
                        postMutation.mutate({ text: replyText.trim(), parentId: c.id });
                      }}
                      className="mt-2 flex gap-2"
                    >
                      <input
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a reply..."
                        className="flex-1 min-h-[38px] px-3 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        type="submit"
                        disabled={postMutation.isPending}
                        className="min-h-[38px] px-3 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                      >
                        Send
                      </button>
                    </form>
                  ) : null}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
