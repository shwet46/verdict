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
    enforceAppCheck: true,
    region: process.env.FUNCTIONS_REGION || 'us-central1',
  },
  async (request) => {
    // 1. Enforce Authentication
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated to search Reddit discussions');
    }

    const query = request.data?.query;
    if (!query || typeof query !== 'string') {
      throw new HttpsError('invalid-argument', 'A valid query string is required');
    }

    const clientId = process.env.REDDIT_CLIENT_ID;
    const clientSecret = process.env.REDDIT_CLIENT_SECRET;

    // 2. Official Reddit OAuth API if credentials provided
    if (clientId && clientSecret) {
      try {
        const authHeader = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
        const tokenRes = await fetch('https://www.reddit.com/api/v1/access_token', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'VerdictApp/1.0.0 (by /u/verdict_bot)',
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
                'User-Agent': 'VerdictApp/1.0.0 (by /u/verdict_bot)',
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
        console.warn('Reddit OAuth fetch failed, falling back to public search:', err);
      }
    }

    // 3. Resilient fallback: public search endpoint with proper user agent
    try {
      const publicRes = await fetch(
        `https://www.reddit.com/search.json?q=${encodeURIComponent(query)}&limit=10&sort=relevance`,
        {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) VerdictApp/1.0',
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

    // Default graceful empty list when rate-limited or offline
    return {
      posts: [],
      source: 'none',
      message: 'No direct Reddit discussions found or Reddit rate-limited',
    };
  },
);
