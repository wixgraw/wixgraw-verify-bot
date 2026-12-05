require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  SlashCommandBuilder,
  PermissionFlagsBits,
  Events,
} = require('discord.js');

const app = express();
app.use(express.static('public'));

// Endpoint wajib untuk pengecekan status online dari UptimeRobot
app.get('/', (req, res) => {
  res.status(200).send('Go Kaizen Bot & Verification Web is Online!');
});
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

function createSignedState(guildId) {
  const payload = Buffer.from(
    JSON.stringify({
      guildId,
      expiresAt: Date.now() + 10 * 60 * 1000,
    })
  ).toString('base64url');

  const signature = crypto
    .createHmac('sha256', process.env.STATE_SECRET)
    .update(payload)
    .digest('base64url');

  return `${payload}.${signature}`;
}

function verifySignedState(stateToken) {
  if (!stateToken || !stateToken.includes('.')) return null;
  const [payload, signature] = stateToken.split('.');

  const expectedSig = crypto
    .createHmac('sha256', process.env.STATE_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.expiresAt || Date.now() > data.expiresAt) return null;
    return data;
  } catch {
    return null;
  }
}

client.once(Events.ClientReady, async (c) => {
  console.log(`Akun APP online sebagai ${c.user.tag}`);

  const infoCommand = new SlashCommandBuilder()
    .setName('kirim-info')
    .setDescription('Kirim pesan Embed informasi resmi menggunakan akun APP')
    .addStringOption((opt) =>
      opt.setName('judul').setDescription('Judul kotak informasi').setRequired(true)
    )
    .addStringOption((opt) =>
      opt
        .setName('isi')
        .setDescription('Isi pesan (gunakan \\n untuk baris baru)')
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

  const setupVerifyCommand = new SlashCommandBuilder()
    .setName('setup-verify')
    .setDescription('Kirim panel banner dan tombol verifikasi ke channel ini')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

  const guild = await client.guilds.fetch(process.env.GUILD_ID);
  await guild.commands.set([infoCommand, setupVerifyCommand]);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'kirim-info') {
    const judul = interaction.options.getString('judul');
    const isi = interaction.options.getString('isi').replace(/\\n/g, '\n');

    const embed = new EmbedBuilder()
      .setColor(0x2b2d31)
      .setTitle(judul)
      .setDescription(isi)
      .setFooter({ text: interaction.guild.name })
      .setTimestamp();

    await interaction.channel.send({ embeds: [embed] });
    return interaction.reply({
      content: 'Pesan informasi berhasil dikirim oleh APP.',
      ephemeral: true,
    });
  }

  if (interaction.commandName === 'setup-verify') {
    const verifyStartUrl = `${process.env.BASE_URL}/verify?guild_id=${interaction.guildId}`;

    const verifyEmbed = new EmbedBuilder()
      .setColor(0x2b2d31)
      .setTitle('Verifikasi Member Komunitas')
      .setDescription(
        [
          'Selamat datang! Untuk mendapatkan akses ke seluruh channel diskusi dan fasilitas komunitas, silakan selesaikan verifikasi akun terlebih dahulu.',
          '',
          '**Langkah Verifikasi:**',
          '1. Tekan tombol **Verifikasi Sekarang** di bawah pesan ini.',
          '2. Klik **Authorize** pada halaman resmi Discord OAuth2.',
          '3. Kembali ke server — role member akan terpasang secara otomatis.',
        ].join('\n')
      )
      .setFooter({ text: `${interaction.guild.name} • Sistem Verifikasi` });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel('Verifikasi Sekarang')
        .setStyle(ButtonStyle.Link)
        .setURL(verifyStartUrl)
    );

    await interaction.channel.send({ embeds: [verifyEmbed], components: [row] });
    return interaction.reply({
      content: 'Panel verifikasi berhasil dikirim.',
      ephemeral: true,
    });
  }
});

app.get('/verify', (req, res) => {
  const guildId = req.query.guild_id || process.env.GUILD_ID;
  const state = createSignedState(guildId);
  const redirectUri = encodeURIComponent(`${process.env.BASE_URL}/auth/callback`);

  const discordAuthUrl =
    `https://discord.com/oauth2/authorize` +
    `?client_id=${process.env.DISCORD_CLIENT_ID}` +
    `&response_type=code` +
    `&redirect_uri=${redirectUri}` +
    `&scope=identify` +
    `&state=${state}`;

  res.redirect(discordAuthUrl);
});

app.get('/auth/callback', async (req, res) => {
  const { code, state } = req.query;
  if (!code || !state) {
    return res.status(400).send(renderPage('Permintaan Tidak Valid', 'Parameter verifikasi tidak lengkap.', false));
  }

  const stateData = verifySignedState(state);
  if (!stateData) {
    return res.status(403).send(renderPage('Sesi Kedaluwarsa', 'Tautan verifikasi sudah kedaluwarsa. Silakan klik ulang tombol di channel #verify.', false));
  }

  try {
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID,
        client_secret: process.env.DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code,
        redirect_uri: `${process.env.BASE_URL}/auth/callback`,
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) throw new Error('Token exchange gagal');

    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const userData = await userRes.json();

    const guild = await client.guilds.fetch(stateData.guildId);
    const member = await guild.members.fetch(userData.id).catch(() => null);

    if (!member) {
      return res.status(404).send(renderPage('Belum Bergabung', 'Akun Discord Anda belum masuk ke dalam server ini.', false));
    }

    await member.roles.add(process.env.VERIFIED_ROLE_ID);

    const welcomeChannel = await guild.channels.fetch(process.env.WELCOME_CHANNEL_ID).catch(() => null);
    if (welcomeChannel) {
      const welcomeEmbed = new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle(`Selamat Datang di ${guild.name}!`)
        .setDescription(`Halo <@${userData.id}>, verifikasi berhasil! Seluruh channel komunitas kini sudah terbuka untukmu.`)
        .setThumbnail(member.user.displayAvatarURL())
        .setTimestamp();
      await welcomeChannel.send({ embeds: [welcomeEmbed] });
    }

    const logChannel = await guild.channels.fetch(process.env.LOG_CHANNEL_ID).catch(() => null);
    if (logChannel) {
      const logEmbed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle('Log Verifikasi Member')
        .addFields(
          { name: 'Member', value: `<@${userData.id}> (${userData.username})`, inline: true },
          { name: 'User ID', value: userData.id, inline: true }
        )
        .setTimestamp();
      await logChannel.send({ embeds: [logEmbed] });
    }

    return res.send(
      renderPage(
        'Verifikasi Berhasil',
        `Halo <strong>${userData.username}</strong>, akun Anda telah terverifikasi. Silakan tutup halaman ini dan kembali ke Discord.`,
        true
      )
    );
  } catch (err) {
    console.error('Error callback:', err);
    return res.status(500).send(renderPage('Gagal Memproses', 'Pastikan posisi role APP berada di atas role member di Server Settings.', false));
  }
});

function renderPage(title, message, success) {
  const accent = success ? '#23a55a' : '#da373c';
  const badge = success ? 'TERVERIFIKASI' : 'GAGAL';
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #111214; color: #f2f3f5; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 16px; }
    .card { background: #1e1f22; border: 1px solid #2b2d31; border-radius: 16px; max-width: 440px; width: 100%; overflow: hidden; box-shadow: 0 12px 32px rgba(0,0,0,0.45); text-align: center; }
    .banner { width: 100%; height: 170px; object-fit: cover; display: block; border-bottom: 3px solid ${accent}; }
    .content { padding: 24px 28px 30px; }
    .badge { display: inline-block; background: ${accent}22; color: ${accent}; border: 1px solid ${accent}; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; padding: 4px 12px; border-radius: 999px; margin-bottom: 12px; }
    h1 { margin: 0 0 10px; font-size: 1.35rem; }
    p { margin: 0; color: #b5bac1; line-height: 1.6; font-size: 0.95rem; }
  </style>
</head>
<body>
  <div class="card">
    <div class="content">
      <div class="badge">${badge}</div>
      <h1>${title}</h1>
      <p>${message}</p>
    </div>
  </div>
</body>
</html>`;
}

app.listen(process.env.PORT, () => {
  console.log(`Server web verifikasi aktif di ${process.env.BASE_URL}`);
});

client.login(process.env.DISCORD_BOT_TOKEN);