require('dotenv').config();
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

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

const BLUE_ACCENT = 0x2563eb; // Garis tepi kiri berwarna biru

// ==========================================
// DATA RULES & PUNISHMENT SYSTEM WIXGRAW
// ==========================================
function buildWixgrawRulesEmbeds() {
  const sections = [
    // 1. Header Utama
    [
      '# WIXGRAW - Rules & Guidelines',
      '*#ForgeYourLegacy*',
      '---',
      '## HAL YANG DILARANG UNTUK DILAKUKAN',
      'WIXGRAW dibangun sebagai komunitas yang mengutamakan rasa hormat, keamanan, kenyamanan, dan kebersamaan. Setiap member diharapkan menjaga lingkungan yang positif agar semua orang dapat berinteraksi dengan baik.',
      '',
      '> Seluruh peraturan di bawah berlaku untuk **Text Channel**, **Voice Channel**, **DM** yang berkaitan dengan aktivitas server, serta fitur komunitas lainnya apabila relevan. Setiap member bertanggung jawab untuk memahami dan mematuhi peraturan yang berlaku. Ketidaktahuan terhadap peraturan tidak membebaskan seseorang dari tanggung jawab atas pelanggaran yang dilakukan.',
    ].join('\n'),

    // Rule 1
    [
      '## 1. Respect Satu Sama Lain',
      'WIXGRAW dibangun atas dasar kebersamaan. Setiap orang berhak merasa aman dan diterima. Pelecehan, diskriminasi, rasisme, hinaan yang menyerang pribadi, intimidasi, ancaman, dan perundungan tidak diperbolehkan.',
      '',
      'Perbedaan pendapat merupakan hal yang wajar selama disampaikan dengan baik dan tidak digunakan untuk merendahkan atau merugikan orang lain.',
    ].join('\n'),

    // Rule 2
    [
      '## 2. Etika Berbicara',
      'Gunakan bahasa yang sopan dan hormati lawan bicara, baik di Text Channel maupun Voice Channel.',
      '',
      'Hindari ucapan yang merendahkan, provokasi, ancaman, serta candaan berlebihan yang mengganggu kenyamanan orang lain. Kata kasar yang digunakan untuk menghina atau melecehkan member tidak diperbolehkan.',
      '',
      'Hindari membawa isu sensitif, seperti politik atau agama, apabila pembahasannya memicu konflik dan mengganggu ketertiban komunitas.',
    ].join('\n'),

    // Rule 3
    [
      '## 3. Circle atau Kelompok',
      'Memiliki teman dekat atau circle pribadi bukanlah suatu pelanggaran. Namun, dilarang menggunakan kelompok untuk mengucilkan, merundung, mengintimidasi, atau sengaja membuat member lain merasa tidak diterima.',
      '',
      'Jangan menjadikan circle sebagai alasan untuk memicu konflik, menyebarkan kebencian, atau mengganggu kenyamanan komunitas.',
    ].join('\n'),

    // Rule 4
    [
      '## 4. Akses dan Fasilitas Server',
      'Role, permission, channel khusus, dan bot merupakan fasilitas yang harus digunakan secara bertanggung jawab.',
      '',
      'Dilarang menyalahgunakan akses, mengubah konfigurasi server tanpa izin, menggunakan bot untuk merugikan orang lain, atau mengeksploitasi bug demi keuntungan pribadi.',
      '',
      'Apabila menemukan bug atau celah keamanan, segera laporkan kepada staff tanpa menyalahgunakannya.',
    ].join('\n'),

    // Rule 5
    [
      '## 5. Keaslian Informasi',
      'Pastikan informasi yang dibagikan tidak boleh menyesatkan dan, jika memungkinkan, memiliki sumber yang jelas.',
      '',
      'Penipuan, pemalsuan bukti, penyamaran untuk memperoleh keuntungan, penyebaran hoaks secara sengaja, dan pembagian tautan berbahaya merupakan pelanggaran.',
      '',
      'Kesalahan informasi yang tidak disengaja sebaiknya segera dikoreksi ketika diketahui.',
    ].join('\n'),

    // Rule 6
    [
      '## 6. Identitas dan Privasi',
      'Identitas setiap member merupakan hak pribadi. Dilarang menyamar sebagai orang lain untuk menipu atau merugikan, membocorkan data pribadi, melakukan doxxing, atau menyebarkan informasi privat tanpa izin.',
      '',
      'Dilarang menyebarkan screenshot DM, foto, rekaman suara, atau percakapan pribadi yang melanggar privasi seseorang tanpa persetujuan yang sesuai.',
    ].join('\n'),

    // Rule 7
    [
      '## 7. Hindari Spam',
      'Gunakan channel secara wajar. Spam berupa teks, gambar, emoji, sticker, soundboard, atau mention berlebihan yang mengganggu member lain tidak diperbolehkan.',
      '',
      'Dilarang melakukan flood chat, mengirim pesan berulang secara sengaja, menggunakan mass mention tanpa alasan yang sah, atau mengacaukan aktivitas server dengan pesan yang tidak relevan.',
    ].join('\n'),

    // Rule 8
    [
      '## 8. Promosi',
      'Segala bentuk promosi, termasuk akun pribadi, server Discord lain, layanan, jual-beli, referral, dan konten beriklan, tidak diperbolehkan tanpa izin staff.',
      '',
      'Pastikan telah memperoleh persetujuan sebelum membagikan konten promosi. Promosi melalui DM kepada member dengan memanfaatkan keanggotaan di WIXGRAW juga tidak diperbolehkan apabila dilakukan tanpa izin atau mengganggu penerima.',
    ].join('\n'),

    // Rule 9
    [
      '## 9. Larangan Mengemis dan Meminta-minta',
      'Member dilarang meminta uang, saldo, item, hadiah, atau keuntungan secara berulang dan memaksa kepada member lain hingga mengganggu kenyamanan komunitas.',
      '',
      'Penipuan atau manipulasi dengan tujuan memperoleh keuntungan akan ditindak lebih tegas oleh staff (kecuali owo dan tidak boleh memaksa).',
    ].join('\n'),

    // Rule 10
    [
      '## 10. Konten Dewasa (NSFW)',
      'WIXGRAW menjaga lingkungan komunitas tetap aman dan nyaman bagi semua member.',
      '',
      'Konten pornografi, seksual eksplisit, kekerasan ekstrem, gore, eksploitasi seksual, serta konten seksual yang melibatkan anak di bawah umur dilarang keras.',
      '',
      'Dilarang membagikan konten terlarang melalui tautan, avatar, banner, nama profil, media, atau sarana lainnya untuk mengakali peraturan ini.',
    ].join('\n'),

    // Rule 11
    [
      '## 11. Gunakan Channel Sesuai Tujuan',
      'Setiap channel memiliki fungsi masing-masing. Gunakan channel sesuai topik dan ketentuan yang telah ditetapkan.',
      '',
      'Hindari percakapan yang tidak relevan secara berlebihan, mengganggu aktivitas channel, atau sengaja mengacaukan diskusi.',
    ].join('\n'),

    // Rule 12
    [
      '## 12. Keamanan Akun dan Server',
      'Dilarang melakukan phishing, pencurian akun, penyebaran malware, scam, atau tindakan yang dapat membahayakan akun maupun perangkat member.',
      '',
      'Jangan mengirim file, tautan, atau instruksi mencurigakan yang bertujuan mencuri informasi, mengambil alih akun, atau merusak perangkat orang lain.',
      '',
      'Dilarang meminta atau menyebarkan password, token akun, kode autentikasi, maupun informasi keamanan rahasia milik orang lain.',
    ].join('\n'),

    // Rule 13
    [
      '## 13. Etika Voice Channel',
      'Setiap member wajib menjaga kenyamanan saat menggunakan Voice Channel.',
      '',
      'Dilarang melakukan soundboard spam, memutar audio dengan volume berlebihan, berteriak secara sengaja untuk mengganggu, menginterupsi percakapan terus menerus, atau menggunakan mikrofon untuk mengacaukan aktivitas member lain.',
      '',
      'Hormati giliran berbicara dan ikuti arahan moderator apabila terjadi gangguan.',
      '',
      'Perekaman atau penyebaran percakapan suara yang bersifat pribadi tanpa persetujuan pihak terkait tidak diperbolehkan.',
    ].join('\n'),

    // Rule 14
    [
      '## 14. Pelecehan Berulang dan Konflik Pribadi',
      'Dilarang melakukan pelecehan berulang, mengeroyok seseorang secara verbal, mengajak member lain menyerang individu tertentu, atau mempermalukan seseorang secara sengaja.',
      '',
      'Konflik pribadi tidak boleh dibawa ke channel publik hingga mengganggu komunitas. Jika terjadi perselisihan, selesaikan dengan itikad baik dan tidak dianggap sebagai tindakan mengganggu komunitas.',
    ].join('\n'),

    // Rule 15
    [
      '## 15. Penyalahgunaan Moderasi dan Penghindaran Hukuman',
      'Dilarang menggunakan akun alternatif untuk menghindari ban, mute, timeout, atau pembatasan lain yang diberikan secara sah oleh staff.',
      '',
      'Dilarang melakukan raid, mengorganisasi serangan terhadap server, mengganggu proses moderasi, memalsukan bukti, atau sengaja memancing keributan agar member lain terkena hukuman.',
      '',
      'Apabila merasa hukuman tidak tepat, gunakan jalur banding yang tersedia daripada mencoba menghindari sanksi.',
    ].join('\n'),

    // Rule 16
    [
      '## 16. Kepatuhan terhadap Staff',
      'Staff bertugas menjaga ketertiban dan kenyamanan komunitas. Member diharapkan mengikuti instruksi moderasi yang wajar dan sesuai peraturan.',
      '',
      'Dilarang mengancam, melecehkan, mengintimidasi, atau sengaja mengganggu staff saat menjalankan tugas.',
      '',
      'Member tetap berhak meminta penjelasan atau mengajukan banding atas tindakan moderasi melalui jalur yang tersedia. Kritik yang disampaikan secara sopan dan dengan itikad baik tidak otomatis dianggap sebagai pelanggaran.',
    ].join('\n'),

    // Rule 17
    [
      '## 17. Pelaporan Pelanggaran',
      'Jika menemukan pelanggaran, laporkan kepada staff melalui kanal atau mekanisme pelaporan yang disediakan.',
      '',
      'Sertakan bukti dan informasi yang relevan apabila tersedia. Jangan menyebarkan tuduhan tanpa dasar atau membawa laporan ke channel publik untuk mempermalukan seseorang.',
      '',
      'Dilarang membuat laporan palsu secara sengaja, memalsukan bukti, atau menyalahgunakan sistem pelaporan untuk menjatuhkan member lain.',
    ].join('\n'),

    // Rule 18
    [
      '## 18. Konten Sensitif dan Spoiler',
      'Gunakan fitur spoiler atau peringatan konten apabila diperlukan, terutama untuk membahas alur cerita, hasil pertandingan, atau materi sensitif yang dapat mengganggu pengalaman member lain.',
      '',
      'Jangan menggunakan spoiler untuk menyembunyikan konten yang sebenarnya dilarang oleh peraturan server. Konten yang melanggar tetap dianggap sebagai pelanggaran meskipun disembunyikan.',
    ].join('\n'),

    // Rule 19
    [
      '## 19. Ketentuan Platform',
      'Setiap member wajib mematuhi Terms of Service, Community Guidelines, serta persyaratan usia resmi yang ditetapkan oleh Discord.',
      '',
      'WIXGRAW tidak menetapkan batas usia tambahan dari pihak server. Namun, setiap member tetap wajib memenuhi persyaratan usia minimum Discord dan ketentuan hukum yang berlaku.',
      '',
      'Dilarang menggunakan WIXGRAW untuk melakukan aktivitas ilegal, mengeksploitasi platform, atau melakukan tindakan lain yang melanggar ketentuan Discord.',
    ].join('\n'),

    // Rule 20
    [
      '## 20. Penyalahgunaan Fasilitas Komunitas',
      'Dilarang menggunakan fasilitas server, event, giveaway, sistem reputasi, atau fitur komunitas lainnya untuk menipu, memanipulasi hasil, mengambil keuntungan secara tidak sah, atau merugikan member lain.',
      '',
      'Dilarang penyalahgunaan fasilitas yaitu ownership voice channel tanpa izin atau merugikan member lain.',
      '',
      'Setiap aktivitas yang memiliki ketentuan khusus wajib mengikuti aturan tambahan yang ditetapkan oleh penyelenggara atau staff.',
    ].join('\n'),

    // Rule 21
    [
      '## 21. Penyalahgunaan Levelling',
      'Dilarang mengirim pesan secara beruntun/spam dengan format yang sama dengan tujuan menaikkan level.',
      '',
      'Dilarang menggunakan selfbot/mengirim pesan otomatis menggunakan bot.',
      '',
      'Apabila ditemukan pelanggaran di atas, member akan di-timeout dan level akan di-reset dari 0 level.',
    ].join('\n'),

    // Rule 22
    [
      '## 22. Penegakan Peraturan dan Sanksi',
      'Setiap pelanggaran akan ditinjau berdasarkan tingkat keparahan, bukti, konteks, dampak, serta riwayat pelanggaran.',
      '',
      'Sanksi yang dapat diberikan meliputi:',
      '* **I.** Teguran atau peringatan lisan.',
      '* **II.** Warning resmi.',
      '* **III.** Timeout atau pembatasan akses sementara.',
      '* **IV.** Kick dari Server.',
      '* **V.** Ban sementara atau permanen.',
      '',
      'Pelanggaran ringan dapat ditangani melalui teguran. Pelanggaran berat, seperti doxxing, scam, ancaman serius, raid, atau eksploitasi keamanan, dapat dikenai sanksi langsung tanpa harus melalui seluruh tahapan.',
      '',
      'Staff bertanggung jawab menerapkan peraturan secara adil dan proporsional. Member dapat mengajukan banding melalui jalur yang tersedia apabila merasa sanksi yang diberikan tidak tepat.',
    ].join('\n'),

    // Penutup Rules
    [
      '## PENUTUP',
      'Dengan bergabung dan berpartisipasi di **WIXGRAW**, setiap member diharapkan memahami serta mematuhi Rules & Guidelines yang berlaku.',
      '',
      'Peraturan ini dibuat bukan untuk membatasi interaksi secara berlebihan, melainkan untuk memastikan semua orang dapat berkomunikasi, berteman, dan berkembang bersama tanpa mengorbankan kenyamanan maupun keamanan orang lain.',
      '',
      'Hormati sesama member, bertanggung jawablah atas tindakan masing-masing, dan bantu jadikan **WIXGRAW** komunitas yang positif bagi semua.',
      '',
      '**WIXGRAW - #ForgeYourLegacy**',
    ].join('\n'),

    // Punishment System Header
    [
      '# WIXGRAW — Punishment System',
      'Sistem penindakan pelanggaran resmi yang berlaku bagi seluruh member di server **WIXGRAW**.',
    ].join('\n'),

    // Punishment 1: Warning
    [
      '## 1. Warning',
      'Diberikan untuk pelanggaran ringan hingga sedang.',
      '### Rules No. 2, 3, 5, 7, 8, 10, 12, 16, dan 17.',
      '* **I.** Maksimal 3 kali warning.',
      '* **II.** Warning ke-3 wajib ditindak dengan Timeout atau Permanent Ban sesuai tingkat pelanggaran.',
      '* **III.** Semua Warning wajib dicatat oleh staff.',
    ].join('\n'),

    // Punishment 2: Timeout
    [
      '## 2. Timeout',
      'Diberikan untuk pelanggaran sedang hingga berat.',
      '### Rules No. 1, 2, 3, 4, 7, 10, 12, 13, 15, 19, dan 20.',
      '* **I.** Durasi: 10 menit hingga 24 jam.',
      '* **II.** Dapat diberikan langsung untuk pelanggaran yang cukup serius.',
      '* **III.** Pelanggaran berulang dapat meningkatkan tingkat sanksi.',
    ].join('\n'),

    // Punishment 3: Permanent Ban / IP Ban
    [
      '## 3. Permanent Ban / IP Ban',
      'Diberikan untuk pelanggaran berat yang membahayakan keamanan atau kenyamanan komunitas.',
      '### Rules No. 5, 6, 9, 11, 13, 14, 16, dan 18.',
      '* **I.** Berlaku permanen tanpa batas waktu.',
      '* **II.** Dapat diberikan tanpa melalui tahapan Warning untuk pelanggaran berat.',
    ].join('\n'),

    // Ketentuan Tambahan
    [
      '## Ketentuan Tambahan',
      '* **I.** Staff wajib mencatat sanksi beserta bukti yang relevan.',
      '* **II.** Tingkat sanksi ditentukan berdasarkan bukti, konteks, dampak, dan riwayat pelanggaran.',
      '* **III.** Member berhak mengajukan banding kepada staff.',
      '* **IV.** Staff wajib menerapkan sanksi secara adil tanpa pilih kasih.',
      '* **V.** Rules No. 20 menjadi dasar penegakan seluruh sanksi yang berlaku.',
      '',
      '**WIXGRAW - #ForgeYourLegacy**',
    ].join('\n'),
  ];

  return sections.map((text) =>
    new EmbedBuilder().setColor(BLUE_ACCENT).setDescription(text)
  );
}

// ==========================================
// HELPER KIRIM EMBED BERTAHAP (AMAN LIMIT DISCORD)
// ==========================================
async function sendEmbedBatches(channel, embeds) {
  let batch = [];
  let charCount = 0;

  for (const embed of embeds) {
    const len = embed.data.description?.length || 0;

    if (batch.length >= 8 || charCount + len > 5200) {
      await channel.send({ embeds: batch });
      batch = [];
      charCount = 0;
    }

    batch.push(embed);
    charCount += len;
  }

  if (batch.length > 0) {
    await channel.send({ embeds: batch });
  }
}

// ==========================================
// REGISTRASI SLASH COMMANDS
// ==========================================
client.once(Events.ClientReady, async (readyClient) => {
  console.log(`Bot WIXGRAW online sebagai ${readyClient.user.tag}`);

  const commands = [
    new SlashCommandBuilder()
      .setName('setup-verify')
      .setDescription('Kirim panel verifikasi member WIXGRAW ke channel ini')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    new SlashCommandBuilder()
      .setName('setup-rules')
      .setDescription('Kirim seluruh panel Rules & Punishment System WIXGRAW ke channel ini')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  ].map((cmd) => cmd.toJSON());

  try {
    const guild = await readyClient.guilds.fetch(process.env.GUILD_ID);
    await guild.commands.set(commands);
    console.log('Slash commands (/setup-verify & /setup-rules) berhasil didaftarkan!');
  } catch (err) {
    console.error('Gagal mendaftarkan slash commands:', err);
  }
});

// ==========================================
// HANDLER SLASH COMMANDS
// ==========================================
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  // Perintah /setup-verify
  if (interaction.commandName === 'setup-verify') {
    const verifyUrl = `${process.env.BASE_URL}/verify?guild_id=${interaction.guildId}`;

    const embed = new EmbedBuilder()
      .setColor(BLUE_ACCENT)
      .setTitle('Verifikasi Member — WIXGRAW')
      .setDescription(
        [
          'Selamat datang di server resmi **WIXGRAW**!',
          'Untuk membuka akses ke seluruh channel diskusi dan voice, silakan lakukan verifikasi akun terlebih dahulu dengan menekan tombol di bawah ini.',
          '',
          '> Proses verifikasi aman melalui otorisasi resmi Discord dan tidak meminta password.',
        ].join('\n')
      )
      .setFooter({ text: 'WIXGRAW Security System' });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel('Verifikasi Sekarang')
        .setStyle(ButtonStyle.Link)
        .setURL(verifyUrl)
    );

    await interaction.reply({ content: 'Panel verifikasi berhasil dikirim!', flags: 64 });
    await interaction.channel.send({ embeds: [embed], components: [row] });
  }

  // Perintah /setup-rules
  if (interaction.commandName === 'setup-rules') {
    await interaction.reply({
      content: 'Sedang mengirim seluruh Rules & Punishment System WIXGRAW...',
      flags: 64,
    });

    const embeds = buildWixgrawRulesEmbeds();
    await sendEmbedBatches(interaction.channel, embeds);
  }
});

client.login(process.env.DISCORD_BOT_TOKEN);
