export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. Halaman Utama (Akses Langsung)
    if (url.pathname === '/') {
      return htmlResponse({
        title: 'Verifikasi Berhasil!',
        badge: 'VERIFIED • WIXGRAW',
        message: 'Verifikasi berhasil! Silakan tutup halaman ini atau tekan tombol di bawah untuk kembali ke server Discord <strong>WIXGRAW</strong>.',
        success: true,
        status: 200,
        guildId: env.GUILD_ID,
        isLanding: false,
      });
    }

    // 2. Redirect ke OAuth2 Discord
    if (url.pathname === '/verify') {
      const guildId = url.searchParams.get('guild_id') || env.GUILD_ID;
      const state = await createSignedState(guildId, env.STATE_SECRET);
      const redirectUri = encodeURIComponent(`${env.BASE_URL}/auth/callback`);

      const discordAuthUrl =
        `https://discord.com/oauth2/authorize` +
        `?client_id=${env.DISCORD_CLIENT_ID}` +
        `&response_type=code` +
        `&redirect_uri=${redirectUri}` +
        `&scope=identify` +
        `&state=${state}`;

      return Response.redirect(discordAuthUrl, 302);
    }

    // 3. Callback OAuth2 & Pemasangan Role Otomatis
    if (url.pathname === '/auth/callback') {
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');

      if (!code || !state) {
        return htmlResponse({
          title: 'Permintaan Tidak Valid',
          badge: 'ERROR 400 • INVALID REQUEST',
          message: 'Parameter verifikasi tidak lengkap. Silakan klik ulang tombol verifikasi di channel Discord.',
          success: false,
          status: 400,
          guildId: env.GUILD_ID,
        });
      }

      const stateData = await verifySignedState(state, env.STATE_SECRET);
      if (!stateData) {
        return htmlResponse({
          title: 'Sesi Kedaluwarsa',
          badge: 'SESSION EXPIRED',
          message: 'Tautan verifikasi sudah tidak berlaku (batas waktu 10 menit). Silakan kembali ke Discord dan klik ulang tombol verifikasi.',
          success: false,
          status: 403,
          guildId: env.GUILD_ID,
        });
      }

      try {
        const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: env.DISCORD_CLIENT_ID,
            client_secret: env.DISCORD_CLIENT_SECRET,
            grant_type: 'authorization_code',
            code,
            redirect_uri: `${env.BASE_URL}/auth/callback`,
          }),
        });

        const tokenData = await tokenRes.json();
        if (!tokenData.access_token) throw new Error('Gagal menukar token OAuth2');

        const userRes = await fetch('https://discord.com/api/users/@me', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        const userData = await userRes.json();

        // Nama asli user Discord yang melakukan verifikasi
        const displayName = escapeHtml(userData.global_name || userData.username);
        const username = escapeHtml(userData.username);

        // URL Avatar Discord user
        const avatarUrl = userData.avatar
          ? `https://cdn.discordapp.com/avatars/${userData.id}/${userData.avatar}.png?size=128`
          : `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(userData.id) >> 22n) % 6}.png`;

        // Pasang role member lewat Discord API
        const roleRes = await fetch(
          `https://discord.com/api/v10/guilds/${stateData.guildId}/members/${userData.id}/roles/${env.VERIFIED_ROLE_ID}`,
          {
            method: 'PUT',
            headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
          }
        );

        if (!roleRes.ok) {
          throw new Error('Gagal memberikan role member');
        }

        // Kirim sambutan ke #welcome (hanya jika ID valid berupa angka)
        if (env.WELCOME_CHANNEL_ID && /^\d+$/.test(env.WELCOME_CHANNEL_ID)) {
          await fetch(`https://discord.com/api/v10/channels/${env.WELCOME_CHANNEL_ID}/messages`, {
            method: 'POST',
            headers: {
              Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              embeds: [{
                color: 0x10b981,
                title: 'Selamat Datang di WIXGRAW!',
                description: `Halo <@${userData.id}>, verifikasi akun berhasil! Seluruh akses channel komunitas **WIXGRAW** kini telah terbuka untukmu.`,
                thumbnail: { url: avatarUrl },
                footer: { text: 'WIXGRAW Verification System' },
                timestamp: new Date().toISOString(),
              }],
            }),
          });
        }

        // Kirim catatan audit ke #staff-logs (hanya jika ID valid berupa angka)
        if (env.LOG_CHANNEL_ID && /^\d+$/.test(env.LOG_CHANNEL_ID)) {
          await fetch(`https://discord.com/api/v10/channels/${env.LOG_CHANNEL_ID}/messages`, {
            method: 'POST',
            headers: {
              Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              embeds: [{
                color: 0x6366f1,
                title: 'WIXGRAW • Log Verifikasi Member',
                thumbnail: { url: avatarUrl },
                fields: [
                  { name: 'Member', value: `<@${userData.id}> (${userData.username})`, inline: true },
                  { name: 'User ID', value: `\`${userData.id}\``, inline: true },
                ],
                timestamp: new Date().toISOString(),
              }],
            }),
          });
        }

        // Tampilan konfirmasi dengan nama user Discord yang verif
        return htmlResponse({
          title: 'Verifikasi Berhasil!',
          badge: 'VERIFIED • ACCESS GRANTED',
          message: `Halo <strong>${displayName}</strong> (@${username}), verifikasi berhasil! Silakan tutup halaman ini atau tekan tombol di bawah untuk kembali ke Discord.`,
          success: true,
          status: 200,
          avatarUrl,
          username: displayName,
          guildId: stateData.guildId,
          isLanding: false,
        });
      } catch (err) {
        return htmlResponse({
          title: 'Verifikasi Gagal',
          badge: 'VERIFICATION FAILED',
          message: 'Sistem gagal menyematkan role. Pastikan kamu sudah bergabung di server <strong>WIXGRAW</strong> dan posisi role APP berada di atas role member.',
          success: false,
          status: 500,
          guildId: stateData.guildId,
        });
      }
    }

    return htmlResponse({
      title: 'Halaman Tidak Ditemukan',
      badge: '404 • NOT FOUND',
      message: 'Alamat yang kamu tuju tidak tersedia pada sistem verifikasi <strong>WIXGRAW</strong>.',
      success: false,
      status: 404,
      guildId: env.GUILD_ID,
    });
  },
};

// ==========================================
// KEAMANAN TOKEN STATE (HMAC-SHA256)
// ==========================================
async function createSignedState(guildId, secret) {
  const jsonStr = JSON.stringify({ guildId, expiresAt: Date.now() + 10 * 60 * 1000 });
  const payload = btoa(jsonStr).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const sig = await signHmac(payload, secret);
  return `${payload}.${sig}`;
}

async function verifySignedState(token, secret) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = await signHmac(payload, secret);
  if (sig !== expected) return null;
  try {
    let b64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    b64 += '='.repeat((4 - (b64.length % 4)) % 4);
    const data = JSON.parse(atob(b64));
    if (!data.expiresAt || Date.now() > data.expiresAt) return null;
    return data;
  } catch {
    return null;
  }
}

async function signHmac(data, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ==========================================
// DESAIN UI WEB WIXGRAW (DARK GLASSMORPHISM)
// ==========================================
function htmlResponse({
  title,
  badge,
  message,
  success,
  status,
  avatarUrl = null,
  username = '',
  guildId = '',
  isLanding = false,
}) {
  const primaryColor = success ? '#10b981' : '#ef4444';
  const glowColor = success ? 'rgba(16, 185, 129, 0.28)' : 'rgba(239, 68, 68, 0.28)';
  const discordDeepLink = guildId ? `discord://-/channels/${guildId}` : 'discord://';

  const statusIcon = success
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="${primaryColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="${primaryColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;

  const avatarBlock = avatarUrl
    ? `<div class="avatar-wrap">
         <img src="${avatarUrl}" alt="${username}" class="avatar" />
         <div class="status-dot"></div>
       </div>`
    : `<div class="icon-wrap">${statusIcon}</div>`;

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — WIXGRAW</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      background-color: #07080c;
      background-image:
        radial-gradient(circle at 50% 0%, ${glowColor} 0%, transparent 55%),
        radial-gradient(circle at 85% 90%, rgba(99, 102, 241, 0.14) 0%, transparent 45%),
        linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px);
      background-size: 100% 100%, 100% 100%, 36px 36px, 36px 36px;
      color: #f8fafc;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    .card {
      position: relative;
      width: 100%;
      max-width: 440px;
      background: rgba(17, 19, 26, 0.82);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 24px;
      padding: 36px 30px 28px;
      text-align: center;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65), 0 0 40px ${glowColor};
      animation: slideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .card::before {
      content: '';
      position: absolute;
      top: 0; left: 24px; right: 24px;
      height: 2px;
      background: linear-gradient(90deg, transparent, ${primaryColor}, transparent);
    }

    @keyframes slideUp {
      from { opacity: 0; transform: translateY(18px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 0.85rem;
      font-weight: 800;
      letter-spacing: 0.22em;
      color: #e2e8f0;
      text-transform: uppercase;
      margin-bottom: 24px;
      padding: 6px 14px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.07);
    }

    .brand-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: ${primaryColor};
      box-shadow: 0 0 10px ${primaryColor};
    }

    .avatar-wrap {
      position: relative;
      width: 84px;
      height: 84px;
      margin: 0 auto 20px;
    }

    .avatar {
      width: 84px;
      height: 84px;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid ${primaryColor};
      box-shadow: 0 0 24px ${glowColor};
    }

    .status-dot {
      position: absolute;
      bottom: 2px;
      right: 2px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: ${primaryColor};
      border: 3px solid #11131a;
    }

    .icon-wrap {
      width: 72px;
      height: 72px;
      margin: 0 auto 20px;
      border-radius: 20px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 25px ${glowColor};
    }

    .icon-wrap svg {
      width: 36px;
      height: 36px;
    }

    .badge {
      display: inline-block;
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      color: ${primaryColor};
      background: ${primaryColor}18;
      border: 1px solid ${primaryColor}45;
      padding: 5px 12px;
      border-radius: 999px;
      margin-bottom: 14px;
    }

    h1 {
      font-size: 1.55rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin-bottom: 10px;
      color: #ffffff;
    }

    p {
      font-size: 0.94rem;
      line-height: 1.65;
      color: #94a3b8;
      margin-bottom: 26px;
    }

    p strong {
      color: #f1f5f9;
      font-weight: 600;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      width: 100%;
      padding: 14px 20px;
      border-radius: 14px;
      background: linear-gradient(135deg, #5865f2 0%, #4752c4 100%);
      color: #ffffff;
      font-size: 0.95rem;
      font-weight: 700;
      text-decoration: none;
      transition: transform 0.18s ease, box-shadow 0.18s ease;
      box-shadow: 0 8px 20px rgba(88, 101, 242, 0.35);
    }

    .btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 12px 26px rgba(88, 101, 242, 0.5);
    }

    .footer {
      margin-top: 24px;
      padding-top: 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      font-size: 0.75rem;
      color: #64748b;
      letter-spacing: 0.04em;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="brand">
      <span class="brand-dot"></span>
      WIXGRAW
    </div>

    ${avatarBlock}

    <div class="badge">${badge}</div>
    <h1>${title}</h1>
    <p>${message}</p>

    ${!isLanding ? `
    <a href="${discordDeepLink}" class="btn">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028z"/></svg>
      Kembali ke Server WIXGRAW
    </a>` : ''}

    <div class="footer">
      &copy; ${new Date().getFullYear()} WIXGRAW Security &bull; Automated Verification
    </div>
  </div>
</body>
</html>`;

  return new Response(html, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
