import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { calculateReadingStats } from "../src/lib/reading-time";
import { htmlToSimpleTiptapJson } from "../src/lib/wp-importer";

const prisma = new PrismaClient();

async function main() {
  console.log("Menjalankan seed database Kowantara News...");

  // 1. Admin User
  const adminEmail = process.env.ADMIN_EMAIL || "admin@kowantaranews.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "kowantara2026";
  const adminName = process.env.ADMIN_NAME || "Redaksi Kowantara";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: { name: adminName },
    create: {
      email: adminEmail,
      name: adminName,
      passwordHash,
    },
  });

  // 2. Global Site Settings
  await prisma.siteSettings.upsert({
    where: { id: "global" },
    update: {},
    create: {
      id: "global",
      siteName: "Kowantara News",
      mastheadText: "Kowantara",
      tagline: "PORTAL BERITA INDEPENDEN KOWANTARA",
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4949",
      titleTemplate: "%s | Kowantara News",
      defaultMetaTitle:
        "Kowantara News — Portal Berita Independen & Suara Komunitas Warteg Nusantara",
      defaultMetaDesc:
        "Portal berita independen dari Komunitas Warung Nusantara (Kowantara) yang menyajikan berita nasional, politik, ekonomi UKM, kuliner, hukum, dan internasional.",
      defaultKeywords:
        "kowantara, kowantara news, warteg, berita nasional, ukm, kuliner, politik, ekonomi indonesia",
      robotsTxt:
        "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api\n",
      orgName: "Kowantara News",
      orgAddress:
        "Graha Kopindo Lt. 2, Jl. Lapangan Roos Raya No. 52/IV, Tebet, Jakarta Selatan 12830",
      orgEmail: "redaksi@kowantaranews.com",
      orgSocialLinks: {
        facebook: "https://facebook.com/kowantaranews",
        twitter: "https://x.com/kowantaranews",
        instagram: "https://instagram.com/kowantaranews",
        youtube: "https://youtube.com/@kowantaranews",
      },
    },
  });

  // 3. Redaksi Kowantara Authors
  const authorsData = [
    {
      name: "Ir. Mukroni",
      slug: "mukroni",
      roleTitle: "Pimpinan Redaksi",
      bio: "Pimpinan Redaksi KowantaraNews dan Ketua Komunitas Warung Nusantara (Kowantara).",
    },
    {
      name: "Bernard M.",
      slug: "bernard-m",
      roleTitle: "Redaktur",
      bio: "Redaktur berita nasional, ekonomi kerakyatan, dan kebijakan publik.",
    },
    {
      name: "Nur Halin Mahun",
      slug: "nur-halin-mahun",
      roleTitle: "Staf Redaksi",
      bio: "Jurnalis lapangan liputan ekonomi UKM, kuliner, dan komunitas warteg Jabodetabek.",
    },
    {
      name: "Rendra Ruren",
      slug: "rendra-ruren",
      roleTitle: "Biro Bogor & Staf Redaksi",
      bio: "Koresponden wilayah Bogor dan Jawa Barat untuk KowantaraNews.",
    },
    {
      name: "Redaksi Kowantara",
      slug: "redaksi-kowantara",
      roleTitle: "Tim Redaksi",
      bio: "Tim redaksi portal berita independen KowantaraNews.",
    },
  ];

  const authorsMap = new Map<string, string>();
  for (const a of authorsData) {
    const saved = await prisma.author.upsert({
      where: { slug: a.slug },
      update: { name: a.name, roleTitle: a.roleTitle },
      create: a,
    });
    authorsMap.set(a.slug, saved.id);
  }

  // 4. Categories (7 Primary Nav + Secondary Kowantara Rubriks)
  const categoriesData = [
    { name: "Nasional", slug: "nasional", isPrimaryNav: true, navOrder: 10 },
    { name: "Politik", slug: "politik", isPrimaryNav: true, navOrder: 20 },
    { name: "Ekonomi & UKM", slug: "ekonomi", isPrimaryNav: true, navOrder: 30 },
    { name: "Kowantara", slug: "berita-kowantara", isPrimaryNav: true, navOrder: 40 },
    { name: "Kuliner", slug: "kuliner", isPrimaryNav: true, navOrder: 50 },
    { name: "Internasional", slug: "internasional", isPrimaryNav: true, navOrder: 60 },
    { name: "Opini", slug: "ruang-opini", isPrimaryNav: true, navOrder: 70 },
    // Secondary Rubriks
    { name: "Daerah", slug: "daerah", isPrimaryNav: false, navOrder: 110 },
    { name: "Metro", slug: "metro", isPrimaryNav: false, navOrder: 120 },
    { name: "Hukum", slug: "hukum", isPrimaryNav: false, navOrder: 130 },
    { name: "Kriminal", slug: "kriminal", isPrimaryNav: false, navOrder: 140 },
    { name: "Humaniora", slug: "humaniora", isPrimaryNav: false, navOrder: 150 },
    { name: "Kesehatan", slug: "kesehatan", isPrimaryNav: false, navOrder: 160 },
    { name: "Olahraga", slug: "olahraga", isPrimaryNav: false, navOrder: 170 },
    { name: "Sejarah", slug: "sejarah", isPrimaryNav: false, navOrder: 180 },
    { name: "Dunia Islam", slug: "dunia-islam", isPrimaryNav: false, navOrder: 190 },
    { name: "Free Palestina", slug: "free-palestina", isPrimaryNav: false, navOrder: 200 },
    { name: "Berita Remojong", slug: "berita-remojong", isPrimaryNav: false, navOrder: 210 },
    { name: "Profile", slug: "profile", isPrimaryNav: false, navOrder: 220 },
    { name: "Hiburan", slug: "hiburan", isPrimaryNav: false, navOrder: 230 },
  ];

  const categoriesMap = new Map<string, string>();
  for (const c of categoriesData) {
    const saved = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: {
        ...c,
        description: `Berita terkini dan laporan mendalam rubrik ${c.name} di Kowantara News.`,
      },
    });
    categoriesMap.set(c.slug, saved.id);
  }

  // 5. Static Press Pages
  const pressPages = [
    {
      title: "Tentang Kami",
      slug: "tentang",
      footerOrder: 1,
      html: `<p><strong>Kowantara News</strong> (kowantaranews.com) adalah portal berita independen dan media siber yang dikelola oleh <strong>Komunitas Warung Nusantara (Kowantara)</strong> bersama jaringan koperasinya.</p><h2>Misi Redaksi</h2><p>Menyajikan informasi yang akurat, berimbang, dan mencerahkan bagi publik Indonesia, sekaligus menjadi jembatan aspirasi bagi pelaku Usaha Mikro, Kecil, dan Menengah (UMKM) serta pengusaha Warung Tegal (Warteg) di seluruh nusantara.</p>`,
    },
    {
      title: "Redaksi",
      slug: "redaksi",
      footerOrder: 2,
      html: `<h2>Susunan Redaksi Kowantara News</h2><ul><li><strong>Pimpinan Umum:</strong> Moris Moniyung</li><li><strong>Pimpinan Redaksi:</strong> Ir. Mukroni</li><li><strong>Redaktur:</strong> Bernard M.</li><li><strong>Staf Redaksi:</strong> Nur Halin Mahun, Rendra Ruren, Razi Nurasa, Miko</li></ul><h3>Biro Daerah & Wilayah</h3><ul><li><strong>Jawa Barat:</strong> Pendi</li><li><strong>Banten:</strong> Asepal</li><li><strong>Jakarta:</strong> Halim</li><li><strong>Bogor:</strong> Rendra</li></ul><p><strong>Alamat Redaksi:</strong> Graha Kopindo Lt. 2, Jl. Lapangan Roos Raya No. 52/IV, Tebet, Jakarta Selatan 12830.</p>`,
    },
    {
      title: "Pedoman Pemberitaan Media Siber",
      slug: "pedoman-pemberitaan-media-siber",
      footerOrder: 3,
      html: `<p>Kemerdekaan berpendapat, kemerdekaan berekspresi, dan kemerdekaan pers adalah hak asasi manusia yang dilindungi Pancasila, Undang-Undang Dasar 1945, dan Deklarasi Universal Hak Asasi Manusia PBB.</p><h2>Verifikasi dan Keberimbangan Berita</h2><p>Pada prinsipnya setiap berita harus melalui verifikasi. Berita yang dapat merugikan pihak lain memerlukan verifikasi pada berita yang sama untuk memenuhi prinsip akurasi dan keberimbangan.</p><h2>Ralat, Koreksi, dan Hak Jawab</h2><p>Ralat, koreksi, dan hak jawab mengacu pada Undang-Undang Pers, Kode Etik Jurnalistik, dan Pedoman Hak Jawab yang ditetapkan Dewan Pers.</p>`,
    },
    {
      title: "Kontak Kami",
      slug: "kontak-kami",
      footerOrder: 4,
      html: `<p>Untuk pengiriman siaran pers, undangan peliputan, koreksi berita, atau kerja sama kemitraan, silakan hubungi Redaksi Kowantara News:</p><ul><li><strong>Alamat:</strong> Graha Kopindo Lt. 2, Jl. Lapangan Roos Raya No. 52/IV, Tebet, Jakarta Selatan 12830</li><li><strong>Email Redaksi:</strong> redaksi@kowantaranews.com</li></ul>`,
    },
    {
      title: "Informasi Iklan",
      slug: "iklan",
      footerOrder: 5,
      html: `<p>Kowantara News membuka ruang kerja sama publikasi, advertorial, dan kemitraan UMKM/Iklan Warteg yang selaras dengan standar editorial kami.</p><p>Hubungi tim bisnis dan redaksi melalui email <strong>redaksi@kowantaranews.com</strong> untuk mendapatkan media kit terbaru.</p>`,
    },
  ];

  for (const p of pressPages) {
    await prisma.staticPage.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        title: p.title,
        slug: p.slug,
        contentHtml: p.html,
        contentJson: htmlToSimpleTiptapJson(p.html),
        metaTitle: p.title,
        metaDescription: `${p.title} — Kowantara News, portal berita independen Komunitas Warung Nusantara.`,
        isPublished: true,
        showInFooter: true,
        footerOrder: p.footerOrder,
      },
    });
  }

  // 6. Only seed fallback sample articles if DB has 0 articles
  const existingCount = await prisma.article.count();
  if (existingCount === 0) {
    const sampleArticles = [
      {
        title: "Kowantara Dorong Percepatan Sertifikasi Halal dan Digitalisasi Pengusaha Warteg Nasional",
        slug: "kowantara-dorong-percepatan-sertifikasi-halal-warteg-nasional",
        excerpt: "Program pendampingan terpadu disiapkan agar ribuan pelaku usaha warung makan rakyat mampu naik kelas dan mengakses rantai pasok pangan yang lebih efisien.",
        categorySlug: "berita-kowantara",
        authorSlug: "mukroni",
        isFeaturedHero: true,
        isEditorsPick: false,
        editorsPickOrder: 0,
        hoursAgo: 2,
        html: `<p><strong>JAKARTA</strong> — Komunitas Warung Nusantara (Kowantara) terus memperkuat komitmennya dalam mendampingi ribuan pengusaha Warung Tegal (Warteg) menghadapi dinamika biaya bahan pokok serta tuntutan standar higienitas modern.</p><h2>Sinergi Koperasi dan Rantai Pasok Pangan</h2><p>Melalui jaringan koperasi yang tersebar di wilayah Jabodetabek dan Jawa Barat, para anggota kini dapat mengakses pasokan beras, minyak goreng, dan bumbu dapur dengan harga yang lebih stabil. Langkah ini dinilai krusial untuk menjaga margin usaha kecil di tengah fluktuasi harga pasar.</p><blockquote>"Warteg bukan sekadar tempat makan terjangkau, melainkan penopang ketahanan pangan harian bagi jutaan pekerja perkotaan. Ketika rantai pasoknya sehat, ekonomi rakyat ikut bergerak."</blockquote><h2>Target Sertifikasi Halal Gratis</h2><p>Selain penguatan koperasi, Kowantara bersama mitra lembaga terkait juga menggencarkan sosialisasi sertifikasi halal jalur <em>self-declare</em> bagi pelaku UMKM kuliner agar kepercayaan konsumen semakin meningkat.</p>`,
      },
      {
        title: "Menjaga Stabilitas Harga Beras dan Pangan Pokok Menjelang Musim Panen Raya",
        slug: "menjaga-stabilitas-harga-beras-dan-pangan-pokok",
        excerpt: "Pelaku usaha mikro sektor kuliner berharap distribusi cadangan pangan pemerintah mampu meredam gejolak harga di pasar tradisional.",
        categorySlug: "ekonomi",
        authorSlug: "bernard-m",
        isFeaturedHero: false,
        isEditorsPick: true,
        editorsPickOrder: 1,
        hoursAgo: 5,
        html: `<p><strong>JAKARTA</strong> — Stabilitas harga pangan pokok kembali menjadi perhatian utama para pelaku UMKM kuliner dan rumah tangga perkotaan dalam beberapa pekan terakhir.</p><h2>Peran Distribusi Pasar Tradisional</h2><p>Pengamat ekonomi kerakyatan menilai bahwa operasi pasar dan penyaluran beras SPHP perlu menjangkau sentra pasar rakyat yang menjadi rujukan utama pedagang warung makan setiap pagi.</p><p>Dengan kepastian pasokan, pelaku usaha mikro tidak perlu menaikkan harga jual porsi makanan secara mendadak yang berisiko menurunkan daya beli masyarakat.</p>`,
      },
      {
        title: "DPR dan Pemerintah Bahas Penguatan Perlindungan Sektor Informal di Wilayah Urban",
        slug: "dpr-dan-pemerintah-bahas-perlindungan-sektor-informal",
        excerpt: "Regulasi akses pembiayaan mikro serta kepastian lokasi usaha menjadi sorotan utama dalam rapat dengar pendapat di Senayan.",
        categorySlug: "politik",
        authorSlug: "bernard-m",
        isFeaturedHero: false,
        isEditorsPick: true,
        editorsPickOrder: 2,
        hoursAgo: 9,
        html: `<p><strong>JAKARTA</strong> — Pembahasan mengenai skema perlindungan dan pemberdayaan pelaku usaha informal kembali mengemuka dalam forum kebijakan nasional pekan ini.</p><h2>Akses Kredit Usaha yang Inklusif</h2><p>Sejumlah asosiasi pedagang menyoroti pentingnya penyederhanaan administrasi Kredit Usaha Rakyat (KUR) tanpa agunan tambahan agar pengusaha kecil di sektor kuliner dan perdagangan ritel dapat mengembangkan usaha secara berkelanjutan.</p>`,
      },
      {
        title: "Jejak Rasa Nusantara: Mengapa Menu Rumahan Warteg Tetap Jadi Primadona Pekerja Kota",
        slug: "jejak-rasa-nusantara-menu-rumahan-warteg-primadona",
        excerpt: "Dari orek tempe hingga sayur asem segar, dapur warteg mempertahankan kekayaan kuliner tradisional dengan kecepatan layanan modern.",
        categorySlug: "kuliner",
        authorSlug: "nur-halin-mahun",
        isFeaturedHero: false,
        isEditorsPick: true,
        editorsPickOrder: 3,
        hoursAgo: 14,
        html: `<p><strong>TEBET</strong> — Di antara menjamurnya kedai kopi dan restoran cepat saji, etalase kaca berisi puluhan lauk rumahan di sudut jalan Jakarta tetap memiliki tempat istimewa di hati warga.</p><h2>Konsistensi Bumbu dan Harga Bersahabat</h2><p>Para pengelola warteg generasi baru kini memadukan resep turun-temurun khas Pantura dengan tata ruang yang lebih terang, bersih, serta opsi pembayaran nontunai QRIS.</p>`,
      },
      {
        title: "Diplomasi Kemanusiaan Indonesia Menguat di Forum Internasional untuk Perdamaian Gaza",
        slug: "diplomasi-kemanusiaan-indonesia-forum-internasional-gaza",
        excerpt: "Pemerintah dan berbagai elemen masyarakat sipil terus menggalang dukungan diplomatik dan bantuan logistik medis bagi warga sipil Palestina.",
        categorySlug: "internasional",
        authorSlug: "redaksi-kowantara",
        isFeaturedHero: false,
        isEditorsPick: true,
        editorsPickOrder: 4,
        hoursAgo: 19,
        html: `<p><strong>JAKARTA</strong> — Indonesia kembali menegaskan posisi konsistennya dalam mendorong gencatan senjata permanen dan pembukaan akses bantuan kemanusiaan tanpa hambatan di Jalur Gaza.</p><h2>Solidaritas Masyarakat Sipil</h2><p>Berbagai organisasi kemasyarakatan dan komunitas di tanah air turut mengoordinasikan pengiriman bantuan kesehatan dan pangan melalui jalur resmi kemanusiaan.</p>`,
      },
      {
        title: "Transformasi Koperasi Modern: Belajar dari Ketangguhan Jejaring Pedagang Pantura",
        slug: "transformasi-koperasi-modern-jejaring-pedagang-pantura",
        excerpt: "Solidaritas sosial dan tata kelola transparan menjadi kunci bertahannya koperasi berbasis komunitas di era ekonomi digital.",
        categorySlug: "ruang-opini",
        authorSlug: "mukroni",
        isFeaturedHero: false,
        isEditorsPick: false,
        editorsPickOrder: 0,
        hoursAgo: 26,
        html: `<p>Selama puluhan tahun, kekuatan ekonomi akar rumput di Indonesia bertumpu pada rasa saling percaya dan gotong royong. Kini, tantangan utamanya adalah memadukan nilai luhur tersebut dengan pencatatan digital yang akuntabel.</p><h2>Dari Paguyuban Menuju Ekosistem Usaha</h2><p>Ketika koperasi mampu mengonsolidasikan daya beli anggotanya, posisi tawar pelaku usaha mikro di hadapan distributor besar akan meningkat secara signifikan.</p>`,
      },
      {
        title: "Revitalisasi Pasar Tradisional Bogor Dorong Omzet Pedagang Pangan Segar",
        slug: "revitalisasi-pasar-tradisional-bogor-dorong-omzet",
        excerpt: "Penataan drainase, pencahayaan, dan zonasi bahan basah membuat kunjungan warga meningkat signifikan sejak awal kuartal.",
        categorySlug: "nasional",
        authorSlug: "rendra-ruren",
        isFeaturedHero: false,
        isEditorsPick: false,
        editorsPickOrder: 0,
        hoursAgo: 32,
        html: `<p><strong>BOGOR</strong> — Wajah baru sejumlah pasar rakyat di Kota dan Kabupaten Bogor mulai menuai respons positif dari pedagang maupun pembeli.</p><p>Lingkungan pasar yang lebih bersih dan tertata mendorong transaksi harian sekaligus membantu pemasok bahan baku kuliner lokal menjaga kesegaran produknya.</p>`,
      },
      {
        title: "Pembayaran QRIS di Warung Makan Rakyat Tumbuh Pesat Sepanjang Tahun",
        slug: "pembayaran-qris-warung-makan-rakyat-tumbuh-pesat",
        excerpt: "Kemudahan transaksi nontunai membantu pedagang mencatat arus kas harian lebih rapi sekaligus mempercepat antrean makan siang.",
        categorySlug: "ekonomi",
        authorSlug: "nur-halin-mahun",
        isFeaturedHero: false,
        isEditorsPick: false,
        editorsPickOrder: 0,
        hoursAgo: 40,
        html: `<p><strong>JAKARTA</strong> — Adopsi pembayaran digital berbasis QRIS tidak lagi terbatas pada pusat perbelanjaan modern. Di berbagai sudut perkantoran Jakarta Selatan dan Pusat, mayoritas warung makan rakyat kini telah menyediakan stiker QRIS di meja kasir.</p><p>Pencatatan transaksi yang terekam otomatis dinilai sangat membantu pelaku UMKM saat mengajukan perluasan modal usaha ke perbankan.</p>`,
      },
    ];

    for (const item of sampleArticles) {
      const stats = calculateReadingStats(item.html);
      const publishedAt = new Date(Date.now() - item.hoursAgo * 3600 * 1000);
      await prisma.article.create({
        data: {
          title: item.title,
          slug: item.slug,
          excerpt: item.excerpt,
          contentHtml: item.html,
          contentJson: htmlToSimpleTiptapJson(item.html),
          contentText: stats.plainText,
          wordCount: stats.wordCount,
          readingTimeMin: stats.readingTimeMin,
          status: "PUBLISHED",
          publishedAt,
          isFeaturedHero: item.isFeaturedHero,
          isEditorsPick: item.isEditorsPick,
          editorsPickOrder: item.editorsPickOrder,
          categoryId:
            categoriesMap.get(item.categorySlug) ??
            Array.from(categoriesMap.values())[0],
          authorId:
            authorsMap.get(item.authorSlug) ??
            Array.from(authorsMap.values())[0],
          metaTitle: item.title.slice(0, 65),
          metaDescription: item.excerpt.slice(0, 160),
        },
      });
    }
  }

  console.log("Seed database Kowantara News selesai.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
