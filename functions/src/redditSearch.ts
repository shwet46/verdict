import { onCall, HttpsError } from 'firebase-functions/v2/https';

export interface RedditPostResult {
  title: string;
  subreddit: string;
  url: string;
  score: number;
  numComments: number;
  selftext: string;
  createdUtc: number;
}

export const redditSearch = onCall(
  {
    enforceAppCheck: false,
    region: process.env.FUNCTIONS_REGION || 'us-central1',
  },
  async (request) => {
    const query = request.data?.query;
    if (!query || typeof query !== 'string') {
      throw new HttpsError('invalid-argument', 'A valid query string is required');
    }

    const clientId = process.env.REDDIT_CLIENT_ID;
    const clientSecret = process.env.REDDIT_CLIENT_SECRET;

    // 1. Official Reddit OAuth API if credentials provided
    if (clientId && clientSecret) {
      try {
        const authHeader = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
        const tokenRes = await fetch('https://www.reddit.com/api/v1/access_token', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'web:verdict-app:v1.0.0 (by /u/verdict_dev)',
          },
          body: 'grant_type=client_credentials',
        });

        if (tokenRes.ok) {
          const tokenData = (await tokenRes.json()) as any;
          const accessToken = tokenData.access_token;

          const searchRes = await fetch(
            `https://oauth.reddit.com/search?q=${encodeURIComponent(query)}&limit=10&sort=relevance`,
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'User-Agent': 'web:verdict-app:v1.0.0 (by /u/verdict_dev)',
              },
            },
          );

          if (searchRes.ok) {
            const searchData = (await searchRes.json()) as any;
            const posts: RedditPostResult[] = (searchData.data?.children || []).map((child: any) => ({
              title: child.data.title,
              subreddit: child.data.subreddit,
              url: `https://reddit.com${child.data.permalink}`,
              score: child.data.score,
              numComments: child.data.num_comments,
              selftext: child.data.selftext?.slice(0, 300) || '',
              createdUtc: child.data.created_utc,
            }));

            return { posts, source: 'reddit_oauth' };
          }
        }
      } catch (err) {
        console.warn('Reddit OAuth fetch failed, falling back to API-key-free PullPush:', err);
      }
    }

    // 2. API-key-free primary fallback: PullPush Reddit search API (not blocked by Reddit anti-bot)
    try {
      const pullRes = await fetch(
        `https://api.pullpush.io/reddit/search/submission/?q=${encodeURIComponent(query)}&size=10&sort=desc&sort_type=score`,
        {
          headers: {
            Accept: 'application/json',
          },
        },
      );

      if (pullRes.ok) {
        const pullData = (await pullRes.json()) as any;
        const posts: RedditPostResult[] = (pullData.data || []).map((item: any) => ({
          title: item.title || '',
          subreddit: item.subreddit || '',
          url: item.permalink ? `https://www.reddit.com${item.permalink}` : item.full_link || '',
          score: Number(item.score || 0),
          numComments: Number(item.num_comments || 0),
          selftext: String(item.selftext || '').slice(0, 300),
          createdUtc: Number(item.created_utc || 0),
        }));
        if (posts.length > 0) {
          return { posts, source: 'pullpush_public' };
        }
      }
    } catch (e) {
      console.warn('PullPush Reddit search error:', e);
    }

    // 3. Secondary public Reddit JSON fallback with compliant User-Agent
    try {
      const publicRes = await fetch(
        `https://www.reddit.com/search.json?q=${encodeURIComponent(query)}&limit=10&sort=relevance`,
        {
          headers: {
            'User-Agent': 'web:verdict-app:v1.0.0 (by /u/verdict_dev)',
            Accept: 'application/json',
          },
        },
      );

      if (publicRes.ok) {
        const publicData = (await publicRes.json()) as any;
        const posts: RedditPostResult[] = (publicData.data?.children || []).map((child: any) => ({
          title: child.data.title,
          subreddit: child.data.subreddit,
          url: `https://reddit.com${child.data.permalink}`,
          score: child.data.score,
          numComments: child.data.num_comments,
          selftext: child.data.selftext?.slice(0, 300) || '',
          createdUtc: child.data.created_utc,
        }));

        return { posts, source: 'reddit_public' };
      }
    } catch (e) {
      console.warn('Public Reddit search error:', e);
    }

    return {
      posts: [],
      source: 'none',
      message: 'No direct Reddit discussions found via public endpoints; client uses Google Search Grounding site:reddit.com.',
    };
  },
);
