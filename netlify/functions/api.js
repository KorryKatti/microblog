const { createClient } = require('@libsql/client');
const sqlite3 = require('sqlite3');

// Turso DB connection - replace with your Turso credentials
const tursoUrl = process.env.TURSO_DATABASE_URL || 'libsql://your-project.turso.tech';
const tursoAuthToken = process.env.TURSO_AUTH_TOKEN || 'your-auth-token';
const db = createClient({ url: tursoUrl, authToken: tursoAuthToken });

const handler = async (event) => {
  // Enable CORS
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Content-Type': 'application/json',
  };

  // Handle OPTIONS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: '',
    };
  }

  // Admin password from environment
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

  // Helper: run a query
  const run = (sql, params = []) => new Promise((resolve, reject) => {
    db.executeSql(sql, params)
      .then(resolve)
      .catch(reject);
  });

  // GET /api/rss - generate RSS feed
  if (event.httpMethod === 'GET' && (event.path === '/api/rss' || event.rawPath === '/api/rss')) {
    try {
      const posts = await run(`
        SELECT id, content_markdown, created_at
        FROM posts
        ORDER BY created_at DESC
        LIMIT 50
      `);

      const rss = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
<channel>
  <title>Microblog</title>
  <link>${event.headers.host ? `https://${event.headers.host}` : ''}</link>
  <description>Recent posts from my microblog</description>
  ${posts.map(p => `
  <item>
    <title>Post from ${new Date(p.created_at).toLocaleDateString()}</title>
    <link>${event.headers.host ? `https://${event.headers.host}` : ''}/#${p.id}</link>
    <description><![CDATA[${p.content_markdown}]]></description>
    <pubDate>${new Date(p.created_at).toUTCString()}</pubDate>
  </item>`).join('')}
</channel>
</rss>`;

      return {
        statusCode: 200,
        headers: { ...headers, 'Content-Type': 'application/xml' },
        body: rss,
      };
    } catch (err) {
      console.error('GET /api/rss error:', err);
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ success: false, error: err.message }),
      };
    }
  }

  // GET /api/posts - fetch posts with optional limit/offset
  if (event.httpMethod === 'GET') {
    try {
      const url = new URL(event.rawPath || event.path, 'http://localhost');
      const limit = parseInt(url.searchParams.get('limit') || '20', 10);
      const offset = parseInt(url.searchParams.get('offset') || '0', 10);

      const posts = await run(`
        SELECT id, content_markdown, image_url, likes_count, created_at,
               author_name, author_handle, author_avatar
        FROM posts
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
      `, [limit, offset]);

      const likes = await run(`
        SELECT post_id, COUNT(*) as like_count
        FROM likes
        GROUP BY post_id
      `);

      const likeCounts = {};
      likes.forEach(row => {
        likeCounts[row.post_id] = row.like_count;
      });

      const postsData = posts.map(p => ({
        id: p.id,
        content_markdown: p.content_markdown,
        image_url: p.image_url,
        likes_count: likeCounts[p.id] || 0,
        created_at: p.created_at,
        author_name: p.author_name,
        author_handle: p.author_handle,
        author_avatar: p.author_avatar,
      }));

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true, posts: postsData }),
      };
    } catch (err) {
      console.error('GET /api/posts error:', err);
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ success: false, error: err.message }),
      };
    }
  }

  // POST /api/posts - admin create new post
  if (event.httpMethod === 'POST') {
    try {
      const body = JSON.parse(event.body || '{}');
      const { content_markdown, image_url } = body;

      // Verify admin password
      const adminPass = body.admin_password;
      if (adminPass !== ADMIN_PASSWORD) {
        return {
          statusCode: 403,
          headers,
          body: JSON.stringify({ success: false, error: 'Invalid admin password' }),
        };
      }

      if (!content_markdown) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ success: false, error: 'content_markdown is required' }),
        };
      }

      const id = crypto.randomUUID();
      const now = new Date().toISOString();

      await run(`
        INSERT INTO posts (id, content_markdown, image_url, created_at, author_name, author_handle, author_avatar)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [id, content_markdown, image_url, now, body.author_name || 'Your Name', body.author_handle || '@yourhandle', body.author_avatar || '/avatar.svg']);

      return {
        statusCode: 201,
        headers,
        body: JSON.stringify({ success: true, post: { id, content_markdown, image_url, likes_count: 0, created_at: now } }),
      };
    } catch (err) {
      console.error('POST /api/posts error:', err);
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ success: false, error: err.message }),
      };
    }
  }

  // DELETE /api/posts - admin delete a post
  if (event.httpMethod === 'DELETE') {
    try {
      const body = JSON.parse(event.body || '{}');
      const { postId, admin_password } = body;

      if (admin_password !== ADMIN_PASSWORD) {
        return {
          statusCode: 403,
          headers,
          body: JSON.stringify({ success: false, error: 'Invalid admin password' }),
        };
      }

      if (!postId) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ success: false, error: 'postId is required' }),
        };
      }

      await run(`DELETE FROM posts WHERE id = ?`, [postId]);
      await run(`DELETE FROM likes WHERE post_id = ?`, [postId]);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true }),
      };
    } catch (err) {
      console.error('DELETE /api/posts error:', err);
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ success: false, error: err.message }),
      };
    }
  }

  // POST /api/like - like/unlike a post
  if (event.httpMethod === 'POST' && event.path.endsWith('/like') || event.rawPath === '/api/like') {
    try {
      const body = JSON.parse(event.body || '{}');
      const { post_id, voter_id } = body;

      if (!post_id) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ success: false, error: 'post_id is required' }),
        };
      }

      // Use voter_id from localStorage or generate a random UUID if not provided
      const id = voter_id || localStorage?.getItem('voter_uuid') || crypto.randomUUID();
      localStorage.setItem('voter_uuid', id);

      // Check if already liked
      const existing = await run(
        `SELECT * FROM likes WHERE post_id = ? AND voter_id = ?`,
        [post_id, id]
      );

      if (existing && existing.rows && existing.rows.length > 0) {
        // Unlike - remove the like
        await run(`DELETE FROM likes WHERE post_id = ? AND voter_id = ?`, [post_id, id]);
        const { rows } = await run(`SELECT COUNT(*) as count FROM likes WHERE post_id = ?`, [post_id]);
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({ success: true, liked: false, likes_count: rows[0].count }),
        };
      } else {
        // Like - add the like
        await run(`INSERT INTO likes (post_id, voter_id) VALUES (?, ?)`, [post_id, id]);
        const { rows } = await run(`SELECT COUNT(*) as count FROM likes WHERE post_id = ?`, [post_id]);
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({ success: true, liked: true, likes_count: rows[0].count }),
        };
      }
    } catch (err) {
      console.error('POST /api/like error:', err);
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ success: false, error: err.message }),
      };
    }
  }

  return {
    statusCode: 404,
    headers,
    body: JSON.stringify({ success: false, error: 'Not found' }),
  };
};

exports.handler = handler;