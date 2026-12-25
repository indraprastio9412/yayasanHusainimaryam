export interface CmsRecord extends Record<string, string> {
  id: string;
}

export type SiteField =
  | "homeTitle"
  | "homeDescription"
  | "homeBackgroundImage"
  | "browserTitle"
  | "siteDescription"
  | "mtsHeroTitle"
  | "mtsHeroDescription"
  | "mtsHeroImage"
  | "raHeroTitle"
  | "raHeroDescription"
  | "raHeroImage"
  | "paudHeroTitle"
  | "paudHeroDescription"
  | "paudHeroImage"
  | "tpqHeroTitle"
  | "tpqHeroDescription"
  | "tpqHeroImage"
  | "statsAccreditation"
  | "statsStudents"
  | "statsStaff"
  | "statsExtracurricular"
  | "statsInstitutions"
  | "raSummary"
  | "mtsSummary"
  | "admissionPageTitle"
  | "admissionTitle"
  | "admissionDescription"
  | "profileAbout"
  | "profileVision"
  | "profileMission"
  | "logoFoundation"
  | "logoRa"
  | "logoMts"
  | "logoPaud"
  | "logoTpq"
  | "raProfile"
  | "paudProfile"
  | "tpqProfile"
  | "raVision"
  | "raMission1"
  | "raMission2"
  | "raMission3"
  | "mtsProfile"
  | "mtsVision"
  | "mtsMission1"
  | "mtsMission2"
  | "mtsMission3"
  | "paudVision"
  | "paudMission1"
  | "paudMission2"
  | "paudMission3"
  | "tpqVision"
  | "tpqMission1"
  | "tpqMission2"
  | "tpqMission3"
  | "contactAddress"
  | "contactWhatsapp"
  | "contactEmail"
  | "virtualTitle"
  | "virtualSubtitle"
  | "contentLoadError"
  | "newsEmptyPrefix"
  | "newsDetailButton"
  | "modalCloseButton"
  | "newsFilterAll"
  | "newsFilterCategory"
  | "ppdbRedirectTitle"
  | "ppdbRedirectDescription"
  | "ppdbOpenWhatsapp"
  | "ppdbClose"
  | "ppdbWhatsappGreeting"
  | "ppdbWhatsappIntro"
  | "ppdbWhatsappClosing"
  | "virtualLocationPrefix"
  | "virtualLocationSeparator"
  | "virtualDefaultSubtitle"
  | "virtualPause"
  | "virtualPlay"
  | "studentFoundationLabel"
  | "studentFoundationName"
  | "studentRaLabel"
  | "studentRaName"
  | "studentPaudLabel"
  | "studentPaudName"
  | "studentTpqLabel"
  | "studentTpqName"
  | "studentMtsLabel"
  | "studentMtsName"
  | "wakaTitle";

export interface SiteContent {
  teachers: {
    ra: CmsRecord[];
    mts: CmsRecord[];
    paud: CmsRecord[];
    tpq: CmsRecord[];
  };
  news: CmsRecord[];
  programs: {
    ra: CmsRecord[];
    mts: CmsRecord[];
    paud: CmsRecord[];
    tpq: CmsRecord[];
  };
  subjects: CmsRecord[];
  activities: {
    ra: CmsRecord[];
    mts: CmsRecord[];
    paud: CmsRecord[];
    tpq: CmsRecord[];
  };
  achievements: CmsRecord[];
  objectives: {
    yayasan: CmsRecord[];
    ra: CmsRecord[];
    mts: CmsRecord[];
    paud: CmsRecord[];
    tpq: CmsRecord[];
  };
  organization: {
    yayasan: CmsRecord[];
    ra: CmsRecord[];
    mts: CmsRecord[];
    paud: CmsRecord[];
    tpq: CmsRecord[];
  };
  virtualTour: {
    scenes: CmsRecord[];
  };
  site: Record<SiteField, string>;
  pageText: CmsRecord[];
}

export type CollectionPath =
  | "teachers.ra"
  | "teachers.mts"
  | "teachers.paud"
  | "teachers.tpq"
  | "news"
  | "programs.ra"
  | "programs.mts"
  | "programs.paud"
  | "programs.tpq"
  | "subjects"
  | "activities.ra"
  | "activities.mts"
  | "activities.paud"
  | "activities.tpq"
  | "achievements.ra"
  | "achievements.mts"
  | "achievements.paud"
  | "achievements.tpq"
  | "objectives.yayasan"
  | "objectives.ra"
  | "objectives.mts"
  | "objectives.paud"
  | "objectives.tpq"
  | "organization.yayasan"
  | "organization.ra"
  | "organization.mts"
  | "organization.paud"
  | "organization.tpq"
  | "virtualTour.scenes";

export interface EditorField {
  key: string;
  label: string;
  type?: "textarea" | "image" | "video" | "select";
  options?: string[];
}

export interface CollectionDefinition {
  path: CollectionPath;
  label: string;
  fields: EditorField[];
  initialValues?: Record<string, string>;
}

export interface SiteFieldDefinition {
  key: SiteField;
  label: string;
  group: string;
  type?: "textarea" | "image";
}

export const collectionDefinitions: CollectionDefinition[] = [
  {
    path: "teachers.ra",
    label: "Guru RA",
    fields: [
      { key: "name", label: "Nama guru" },
      { key: "role", label: "Jabatan / mata pelajaran" },
      { key: "photo", label: "Foto guru", type: "image" },
    ],
  },
  {
    path: "teachers.mts",
    label: "Guru MTs",
    fields: [
      { key: "name", label: "Nama guru" },
      { key: "role", label: "Jabatan / mata pelajaran" },
      { key: "photo", label: "Foto guru", type: "image" },
    ],
  },
  {
    path: "teachers.paud",
    label: "Guru PAUD Ar-Rahman",
    fields: [
      { key: "name", label: "Nama guru" },
      { key: "role", label: "Jabatan / mata pelajaran" },
      { key: "photo", label: "Foto guru", type: "image" },
    ],
  },
  {
    path: "teachers.tpq",
    label: "Guru TPQ Ar-Rahman",
    fields: [
      { key: "name", label: "Nama guru" },
      { key: "role", label: "Jabatan / mata pelajaran" },
      { key: "photo", label: "Foto guru", type: "image" },
    ],
  },
  {
    path: "news",
    label: "Berita & galeri",
    fields: [
      { key: "title", label: "Judul" },
      { key: "category", label: "Kategori (Yayasan, RA, MTs, PAUD, atau TPQ)" },
      { key: "type", label: "Jenis berita / kegiatan" },
      { key: "date", label: "Tanggal" },
      { key: "desc", label: "Deskripsi", type: "textarea" },
      { key: "image", label: "Foto berita", type: "image" },
    ],
  },
  {
    path: "subjects",
    label: "Mata pelajaran MTs",
    fields: [{ key: "name", label: "Nama mata pelajaran" }],
  },
  {
    path: "programs.ra",
    label: "Program RA",
    fields: [
      { key: "title", label: "Nama program" },
      { key: "description", label: "Deskripsi", type: "textarea" },
    ],
  },
  {
    path: "programs.mts",
    label: "Kurikulum MTs",
    fields: [
      { key: "title", label: "Nama program / kurikulum" },
      { key: "description", label: "Deskripsi", type: "textarea" },
    ],
  },
  {
    path: "programs.paud",
    label: "Program PAUD Ar-Rahman",
    fields: [
      { key: "title", label: "Nama program" },
      { key: "description", label: "Deskripsi", type: "textarea" },
    ],
  },
  {
    path: "programs.tpq",
    label: "Program TPQ Ar-Rahman",
    fields: [
      { key: "title", label: "Nama program" },
      { key: "description", label: "Deskripsi", type: "textarea" },
    ],
  },
  {
    path: "activities.ra",
    label: "Kegiatan RA",
    fields: [
      { key: "title", label: "Nama kegiatan" },
      { key: "description", label: "Deskripsi", type: "textarea" },
    ],
  },
  {
    path: "activities.mts",
    label: "Ekstrakurikuler MTs",
    fields: [
      { key: "title", label: "Nama kegiatan" },
      { key: "description", label: "Deskripsi", type: "textarea" },
    ],
  },
  {
    path: "activities.paud",
    label: "Kegiatan PAUD Ar-Rahman",
    fields: [
      { key: "title", label: "Nama kegiatan" },
      { key: "description", label: "Deskripsi", type: "textarea" },
    ],
  },
  {
    path: "activities.tpq",
    label: "Kegiatan TPQ Ar-Rahman",
    fields: [
      { key: "title", label: "Nama kegiatan" },
      { key: "description", label: "Deskripsi", type: "textarea" },
    ],
  },
  {
    path: "achievements.ra",
    label: "Prestasi RA",
    fields: [
      { key: "level", label: "Tingkat prestasi" },
      { key: "title", label: "Nama prestasi" },
      { key: "description", label: "Keterangan", type: "textarea" },
      { key: "image", label: "Foto prestasi", type: "image" },
    ],
    initialValues: { institution: "ra" },
  },
  {
    path: "achievements.mts",
    label: "Prestasi MTs",
    fields: [
      { key: "level", label: "Tingkat prestasi" },
      { key: "title", label: "Nama prestasi" },
      { key: "description", label: "Keterangan", type: "textarea" },
      { key: "image", label: "Foto prestasi", type: "image" },
    ],
    initialValues: { institution: "mts" },
  },
  {
    path: "achievements.paud",
    label: "Prestasi PAUD Ar-Rahman",
    fields: [
      { key: "level", label: "Tingkat prestasi" },
      { key: "title", label: "Nama prestasi" },
      { key: "description", label: "Keterangan", type: "textarea" },
      { key: "image", label: "Foto prestasi", type: "image" },
    ],
    initialValues: { institution: "paud" },
  },
  {
    path: "achievements.tpq",
    label: "Prestasi TPQ Ar-Rahman",
    fields: [
      { key: "level", label: "Tingkat prestasi" },
      { key: "title", label: "Nama prestasi" },
      { key: "description", label: "Keterangan", type: "textarea" },
      { key: "image", label: "Foto prestasi", type: "image" },
    ],
    initialValues: { institution: "tpq" },
  },
  ...(["yayasan", "ra", "mts", "paud", "tpq"] as const).map((unit) => ({
    path: `objectives.${unit}` as CollectionPath,
    label: `Visi, misi & tujuan ${unit === "yayasan" ? "yayasan" : unit.toUpperCase()}`,
    fields: [
      {
        key: "type",
        label: "Jenis",
        type: "select" as const,
        options: ["Visi", "Misi", "Tujuan"],
      },
      { key: "text", label: "Isi", type: "textarea" as const },
    ],
    initialValues: { type: "Misi" },
  })),
  {
    path: "organization.yayasan",
    label: "Struktur yayasan",
    fields: [
      { key: "role", label: "Jabatan" },
      { key: "name", label: "Nama pengurus" },
      { key: "description", label: "Keterangan", type: "textarea" },
      { key: "photo", label: "Foto pengurus (kotak)", type: "image" },
    ],
  },
  {
    path: "organization.ra",
    label: "Struktur Pengurus RA",
    fields: [
      { key: "role", label: "Jabatan" },
      { key: "name", label: "Nama pengurus" },
      { key: "description", label: "Keterangan", type: "textarea" },
      { key: "photo", label: "Foto pengurus (kotak)", type: "image" },
    ],
  },
  {
    path: "organization.mts",
    label: "Struktur Pengurus MTs",
    fields: [
      { key: "role", label: "Jabatan" },
      { key: "name", label: "Nama pengurus" },
      { key: "description", label: "Kelompok / keterangan", type: "textarea" },
      { key: "photo", label: "Foto pengurus (kotak)", type: "image" },
    ],
  },
  {
    path: "organization.paud",
    label: "Struktur Pengurus PAUD Ar-Rahman",
    fields: [
      { key: "role", label: "Jabatan" },
      { key: "name", label: "Nama pengurus" },
      { key: "description", label: "Keterangan", type: "textarea" },
      { key: "photo", label: "Foto pengurus (kotak)", type: "image" },
    ],
  },
  {
    path: "organization.tpq",
    label: "Struktur Pengurus TPQ Ar-Rahman",
    fields: [
      { key: "role", label: "Jabatan" },
      { key: "name", label: "Nama pengurus" },
      { key: "description", label: "Keterangan", type: "textarea" },
      { key: "photo", label: "Foto pengurus (kotak)", type: "image" },
    ],
  },
  {
    path: "virtualTour.scenes",
    label: "Lokasi virtual tour",
    fields: [
      { key: "name", label: "Nama lokasi" },
      { key: "category", label: "Kategori (Yayasan, RA, MTs, PAUD, atau TPQ)" },
      { key: "subtitle", label: "Keterangan lokasi", type: "textarea" },
      { key: "bannerText", label: "Teks papan gedung" },
      { key: "image", label: "Foto panorama/lokasi", type: "image" },
      { key: "video", label: "Video panorama/lokasi", type: "video" },
      { key: "skyTop", label: "Warna langit atas" },
      { key: "skyBottom", label: "Warna langit bawah" },
      { key: "groundColor", label: "Warna lantai/lapangan" },
      { key: "accentColor", label: "Warna aksen/atap" },
      { key: "wallColor", label: "Warna gedung" },
      { key: "hotspots", label: "Hotspot (format JSON)", type: "textarea" },
    ],
  },
];

export const siteFieldDefinitions: SiteFieldDefinition[] = [
  { key: "homeTitle", label: "Judul utama beranda", group: "Beranda" },
  {
    key: "homeDescription",
    label: "Deskripsi beranda",
    group: "Beranda",
    type: "textarea",
  },
  {
    key: "homeBackgroundImage",
    label: "Foto latar beranda utama",
    group: "Beranda",
    type: "image",
  },
  {
    key: "browserTitle",
    label: "Judul tab browser",
    group: "SEO dan tab browser",
  },
  {
    key: "siteDescription",
    label: "Deskripsi situs",
    group: "SEO dan tab browser",
    type: "textarea",
  },
  { key: "mtsHeroTitle", label: "Judul slide MTs", group: "Beranda" },
  {
    key: "mtsHeroDescription",
    label: "Deskripsi slide MTs",
    group: "Beranda",
    type: "textarea",
  },
  {
    key: "mtsHeroImage",
    label: "Foto latar slide MTs",
    group: "Beranda",
    type: "image",
  },
  { key: "raHeroTitle", label: "Judul slide RA", group: "Beranda" },
  {
    key: "raHeroDescription",
    label: "Deskripsi slide RA",
    group: "Beranda",
    type: "textarea",
  },
  {
    key: "raHeroImage",
    label: "Foto latar slide RA",
    group: "Beranda",
    type: "image",
  },
  {
    key: "paudHeroTitle",
    label: "Judul slide PAUD Ar-Rahman",
    group: "Beranda",
  },
  {
    key: "paudHeroDescription",
    label: "Deskripsi slide PAUD Ar-Rahman",
    group: "Beranda",
    type: "textarea",
  },
  {
    key: "paudHeroImage",
    label: "Foto latar slide PAUD Ar-Rahman",
    group: "Beranda",
    type: "image",
  },
  { key: "tpqHeroTitle", label: "Judul slide TPQ Ar-Rahman", group: "Beranda" },
  {
    key: "tpqHeroDescription",
    label: "Deskripsi slide TPQ Ar-Rahman",
    group: "Beranda",
    type: "textarea",
  },
  {
    key: "tpqHeroImage",
    label: "Foto latar slide TPQ Ar-Rahman",
    group: "Beranda",
    type: "image",
  },
  {
    key: "statsAccreditation",
    label: "Akreditasi",
    group: "Statistik beranda",
  },
  { key: "statsStudents", label: "Jumlah siswa", group: "Statistik beranda" },
  {
    key: "statsStaff",
    label: "Jumlah guru & staf",
    group: "Statistik beranda",
  },
  {
    key: "statsExtracurricular",
    label: "Jumlah ekstrakurikuler",
    group: "Statistik beranda",
  },
  {
    key: "statsInstitutions",
    label: "Jumlah lembaga",
    group: "Statistik beranda",
  },
  {
    key: "raSummary",
    label: "Ringkasan RA di beranda",
    group: "Beranda",
    type: "textarea",
  },
  {
    key: "mtsSummary",
    label: "Ringkasan MTs di beranda",
    group: "Beranda",
    type: "textarea",
  },
  { key: "admissionPageTitle", label: "Judul halaman PPDB", group: "PPDB" },
  {
    key: "admissionTitle",
    label: "Judul pengumuman PPDB",
    group: "PPDB",
    type: "textarea",
  },
  {
    key: "admissionDescription",
    label: "Deskripsi PPDB",
    group: "PPDB",
    type: "textarea",
  },
  {
    key: "profileAbout",
    label: "Tentang yayasan",
    group: "Profil yayasan",
    type: "textarea",
  },
  {
    key: "profileVision",
    label: "Visi yayasan",
    group: "Profil yayasan",
    type: "textarea",
  },
  {
    key: "profileMission",
    label: "Misi yayasan",
    group: "Profil yayasan",
    type: "textarea",
  },
  {
    key: "logoFoundation",
    label: "Logo Yayasan (termasuk ikon tab browser)",
    group: "Logo dan identitas",
    type: "image",
  },
  {
    key: "logoRa",
    label: "Logo RA",
    group: "Logo dan identitas",
    type: "image",
  },
  {
    key: "logoMts",
    label: "Logo MTs",
    group: "Logo dan identitas",
    type: "image",
  },
  {
    key: "logoPaud",
    label: "Logo PAUD Ar-Rahman",
    group: "Logo dan identitas",
    type: "image",
  },
  {
    key: "logoTpq",
    label: "Logo TPQ Ar-Rahman",
    group: "Logo dan identitas",
    type: "image",
  },
  {
    key: "raProfile",
    label: "Profil RA",
    group: "Informasi RA",
    type: "textarea",
  },
  {
    key: "paudProfile",
    label: "Profil PAUD Ar-Rahman",
    group: "Informasi PAUD Ar-Rahman",
    type: "textarea",
  },
  {
    key: "tpqProfile",
    label: "Profil TPQ Ar-Rahman",
    group: "Informasi TPQ Ar-Rahman",
    type: "textarea",
  },
  {
    key: "raVision",
    label: "Visi RA",
    group: "Informasi RA",
    type: "textarea",
  },
  {
    key: "raMission1",
    label: "Misi RA 1",
    group: "Informasi RA",
    type: "textarea",
  },
  {
    key: "raMission2",
    label: "Misi RA 2",
    group: "Informasi RA",
    type: "textarea",
  },
  {
    key: "raMission3",
    label: "Misi RA 3",
    group: "Informasi RA",
    type: "textarea",
  },
  {
    key: "mtsProfile",
    label: "Profil MTs",
    group: "Informasi MTs",
    type: "textarea",
  },
  {
    key: "mtsVision",
    label: "Visi MTs",
    group: "Informasi MTs",
    type: "textarea",
  },
  {
    key: "mtsMission1",
    label: "Misi MTs 1",
    group: "Informasi MTs",
    type: "textarea",
  },
  {
    key: "mtsMission2",
    label: "Misi MTs 2",
    group: "Informasi MTs",
    type: "textarea",
  },
  {
    key: "mtsMission3",
    label: "Misi MTs 3",
    group: "Informasi MTs",
    type: "textarea",
  },
  {
    key: "paudVision",
    label: "Visi PAUD Ar-Rahman",
    group: "Informasi PAUD Ar-Rahman",
    type: "textarea",
  },
  {
    key: "paudMission1",
    label: "Misi PAUD 1",
    group: "Informasi PAUD Ar-Rahman",
    type: "textarea",
  },
  {
    key: "paudMission2",
    label: "Misi PAUD 2",
    group: "Informasi PAUD Ar-Rahman",
    type: "textarea",
  },
  {
    key: "paudMission3",
    label: "Misi PAUD 3",
    group: "Informasi PAUD Ar-Rahman",
    type: "textarea",
  },
  {
    key: "tpqVision",
    label: "Visi TPQ Ar-Rahman",
    group: "Informasi TPQ Ar-Rahman",
    type: "textarea",
  },
  {
    key: "tpqMission1",
    label: "Misi TPQ 1",
    group: "Informasi TPQ Ar-Rahman",
    type: "textarea",
  },
  {
    key: "tpqMission2",
    label: "Misi TPQ 2",
    group: "Informasi TPQ Ar-Rahman",
    type: "textarea",
  },
  {
    key: "tpqMission3",
    label: "Misi TPQ 3",
    group: "Informasi TPQ Ar-Rahman",
    type: "textarea",
  },
  { key: "contactAddress", label: "Alamat", group: "Kontak", type: "textarea" },
  { key: "contactWhatsapp", label: "Nomor WhatsApp", group: "Kontak" },
  { key: "contactEmail", label: "Email", group: "Kontak" },
  {
    key: "virtualTitle",
    label: "Judul halaman virtual tour",
    group: "Virtual tour",
  },
  {
    key: "virtualSubtitle",
    label: "Keterangan halaman virtual tour",
    group: "Virtual tour",
    type: "textarea",
  },
  {
    key: "contentLoadError",
    label: "Pesan jika konten gagal dimuat",
    group: "Teks interaksi",
    type: "textarea",
  },
  {
    key: "newsEmptyPrefix",
    label: "Pesan berita/galeri kosong",
    group: "Teks interaksi",
    type: "textarea",
  },
  {
    key: "newsDetailButton",
    label: "Tombol lihat detail berita",
    group: "Teks interaksi",
  },
  {
    key: "modalCloseButton",
    label: "Tombol tutup modal",
    group: "Teks interaksi",
  },
  {
    key: "newsFilterAll",
    label: "Label filter berita semua",
    group: "Teks interaksi",
  },
  {
    key: "newsFilterCategory",
    label: "Label filter berita per kategori",
    group: "Teks interaksi",
  },
  {
    key: "ppdbRedirectTitle",
    label: "Judul konfirmasi pengalihan PPDB",
    group: "Teks interaksi",
  },
  {
    key: "ppdbRedirectDescription",
    label: "Deskripsi konfirmasi pengalihan PPDB",
    group: "Teks interaksi",
    type: "textarea",
  },
  {
    key: "ppdbOpenWhatsapp",
    label: "Tombol buka WhatsApp PPDB",
    group: "Teks interaksi",
  },
  {
    key: "ppdbClose",
    label: "Tombol tutup konfirmasi PPDB",
    group: "Teks interaksi",
  },
  {
    key: "ppdbWhatsappGreeting",
    label: "Pembuka pesan WhatsApp PPDB",
    group: "Teks interaksi",
    type: "textarea",
  },
  {
    key: "ppdbWhatsappIntro",
    label: "Isi pembuka pesan WhatsApp PPDB",
    group: "Teks interaksi",
    type: "textarea",
  },
  {
    key: "ppdbWhatsappClosing",
    label: "Penutup pesan WhatsApp PPDB",
    group: "Teks interaksi",
    type: "textarea",
  },
  {
    key: "virtualLocationPrefix",
    label: "Awalan nomor lokasi virtual tour",
    group: "Virtual tour",
  },
  {
    key: "virtualLocationSeparator",
    label: "Pemenggal lokasi dan kategori virtual tour",
    group: "Virtual tour",
  },
  {
    key: "virtualDefaultSubtitle",
    label: "Petunjuk default virtual tour",
    group: "Virtual tour",
    type: "textarea",
  },
  {
    key: "virtualPause",
    label: "Tombol jeda virtual tour",
    group: "Virtual tour",
  },
  {
    key: "virtualPlay",
    label: "Tombol putar virtual tour",
    group: "Virtual tour",
  },
  {
    key: "studentFoundationLabel",
    label: "Judul peserta yayasan pada struktur",
    group: "Struktur lembaga",
  },
  {
    key: "studentFoundationName",
    label: "Nama kelompok peserta yayasan",
    group: "Struktur lembaga",
  },
  {
    key: "studentRaLabel",
    label: "Judul peserta RA pada struktur",
    group: "Struktur lembaga",
  },
  {
    key: "studentRaName",
    label: "Nama kelompok peserta RA",
    group: "Struktur lembaga",
  },
  {
    key: "studentPaudLabel",
    label: "Judul peserta PAUD pada struktur",
    group: "Struktur lembaga",
  },
  {
    key: "studentPaudName",
    label: "Nama kelompok peserta PAUD",
    group: "Struktur lembaga",
  },
  {
    key: "studentTpqLabel",
    label: "Judul santri TPQ pada struktur",
    group: "Struktur lembaga",
  },
  {
    key: "studentTpqName",
    label: "Nama kelompok santri TPQ",
    group: "Struktur lembaga",
  },
  {
    key: "studentMtsLabel",
    label: "Judul peserta MTs pada struktur",
    group: "Struktur lembaga",
  },
  {
    key: "studentMtsName",
    label: "Nama kelompok peserta MTs",
    group: "Struktur lembaga",
  },
  {
    key: "wakaTitle",
    label: "Judul Wakil Kepala pada struktur MTs",
    group: "Struktur lembaga",
  },
];

export function getCollection(content: SiteContent, path: CollectionPath) {
  switch (path) {
    case "teachers.ra":
      return content.teachers.ra;
    case "teachers.mts":
      return content.teachers.mts;
    case "teachers.paud":
      return content.teachers.paud;
    case "teachers.tpq":
      return content.teachers.tpq;
    case "news":
      return content.news;
    case "programs.ra":
      return content.programs.ra;
    case "programs.mts":
      return content.programs.mts;
    case "programs.paud":
      return content.programs.paud;
    case "programs.tpq":
      return content.programs.tpq;
    case "subjects":
      return content.subjects;
    case "activities.ra":
      return content.activities.ra;
    case "activities.mts":
      return content.activities.mts;
    case "activities.paud":
      return content.activities.paud;
    case "activities.tpq":
      return content.activities.tpq;
    case "achievements.ra":
      return content.achievements.filter((item) => item.institution === "ra");
    case "achievements.mts":
      return content.achievements.filter((item) => item.institution === "mts");
    case "achievements.paud":
      return content.achievements.filter((item) => item.institution === "paud");
    case "achievements.tpq":
      return content.achievements.filter((item) => item.institution === "tpq");
    case "objectives.yayasan":
      return content.objectives.yayasan;
    case "objectives.ra":
      return content.objectives.ra;
    case "objectives.mts":
      return content.objectives.mts;
    case "objectives.paud":
      return content.objectives.paud;
    case "objectives.tpq":
      return content.objectives.tpq;
    case "organization.yayasan":
      return content.organization.yayasan;
    case "organization.ra":
      return content.organization.ra;
    case "organization.mts":
      return content.organization.mts;
    case "organization.paud":
      return content.organization.paud;
    case "organization.tpq":
      return content.organization.tpq;
    case "virtualTour.scenes":
      return content.virtualTour.scenes;
  }
}

export function updateCollection(
  content: SiteContent,
  path: CollectionPath,
  records: CmsRecord[],
): SiteContent {
  switch (path) {
    case "teachers.ra":
      return { ...content, teachers: { ...content.teachers, ra: records } };
    case "teachers.mts":
      return { ...content, teachers: { ...content.teachers, mts: records } };
    case "teachers.paud":
      return { ...content, teachers: { ...content.teachers, paud: records } };
    case "teachers.tpq":
      return { ...content, teachers: { ...content.teachers, tpq: records } };
    case "news":
      return { ...content, news: records };
    case "programs.ra":
      return { ...content, programs: { ...content.programs, ra: records } };
    case "programs.mts":
      return { ...content, programs: { ...content.programs, mts: records } };
    case "programs.paud":
      return { ...content, programs: { ...content.programs, paud: records } };
    case "programs.tpq":
      return { ...content, programs: { ...content.programs, tpq: records } };
    case "subjects":
      return { ...content, subjects: records };
    case "activities.ra":
      return { ...content, activities: { ...content.activities, ra: records } };
    case "activities.mts":
      return {
        ...content,
        activities: { ...content.activities, mts: records },
      };
    case "activities.paud":
      return {
        ...content,
        activities: { ...content.activities, paud: records },
      };
    case "activities.tpq":
      return {
        ...content,
        activities: { ...content.activities, tpq: records },
      };
    case "achievements.ra":
    case "achievements.mts":
    case "achievements.paud":
    case "achievements.tpq": {
      const institution = path.split(".")[1];
      return {
        ...content,
        achievements: [
          ...content.achievements.filter(
            (item) => item.institution !== institution,
          ),
          ...records,
        ],
      };
    }
    case "objectives.yayasan":
      return {
        ...content,
        objectives: { ...content.objectives, yayasan: records },
      };
    case "objectives.ra":
      return { ...content, objectives: { ...content.objectives, ra: records } };
    case "objectives.mts":
      return {
        ...content,
        objectives: { ...content.objectives, mts: records },
      };
    case "objectives.paud":
      return {
        ...content,
        objectives: { ...content.objectives, paud: records },
      };
    case "objectives.tpq":
      return {
        ...content,
        objectives: { ...content.objectives, tpq: records },
      };
    case "organization.yayasan":
      return {
        ...content,
        organization: { ...content.organization, yayasan: records },
      };
    case "organization.ra":
      return {
        ...content,
        organization: { ...content.organization, ra: records },
      };
    case "organization.mts":
      return {
        ...content,
        organization: { ...content.organization, mts: records },
      };
    case "organization.paud":
      return {
        ...content,
        organization: { ...content.organization, paud: records },
      };
    case "organization.tpq":
      return {
        ...content,
        organization: { ...content.organization, tpq: records },
      };
    case "virtualTour.scenes":
      return {
        ...content,
        virtualTour: { ...content.virtualTour, scenes: records },
      };
  }
}

export function isSiteContent(value: unknown): value is SiteContent {
  if (!value || typeof value !== "object") return false;
  const content = value as Record<string, unknown>;
  const isPlainVirtualTour = (
    tour: unknown,
  ): tour is { scenes: CmsRecord[] } => {
    if (tour === null || typeof tour !== "object") return false;
    const scenes = (tour as Record<string, unknown>).scenes;
    return (
      Array.isArray(scenes) &&
      scenes.every(
        (item: unknown) =>
          item !== null &&
          typeof item === "object" &&
          !Array.isArray(item) &&
          Object.entries(item).every(([key, fieldValue]) =>
            key === "id"
              ? typeof fieldValue === "string"
              : typeof fieldValue === "string",
          ),
      )
    );
  };
  const isRecordArray = (items: unknown): items is CmsRecord[] =>
    Array.isArray(items) &&
    items.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        !Array.isArray(item) &&
        Object.entries(item).every(([key, fieldValue]) =>
          key === "id"
            ? typeof fieldValue === "string"
            : typeof fieldValue === "string",
        ),
    );
  const isGroup = (group: unknown, keys: string[]) =>
    group !== null &&
    typeof group === "object" &&
    keys.every((key) => isRecordArray((group as Record<string, unknown>)[key]));

  if (
    !isGroup(content.teachers, ["ra", "mts", "paud", "tpq"]) ||
    !isGroup(content.programs, ["ra", "mts", "paud", "tpq"]) ||
    !isGroup(content.activities, ["ra", "mts", "paud", "tpq"]) ||
    !isGroup(content.organization, ["yayasan", "ra", "mts", "paud", "tpq"]) ||
    !isGroup(content.objectives, ["yayasan", "ra", "mts", "paud", "tpq"]) ||
    !isRecordArray(content.news) ||
    !isRecordArray(content.subjects) ||
    !isRecordArray(content.achievements) ||
    !isRecordArray(content.pageText) ||
    !content.site ||
    typeof content.site !== "object"
  ) {
    return false;
  }

  if (
    content.virtualTour !== undefined &&
    !isPlainVirtualTour(content.virtualTour)
  ) {
    return false;
  }

  const site = content.site as Record<string, unknown>;
  return Object.values(site).every((field) => typeof field === "string");
}

export function normalizeSiteContent(
  value: SiteContent | Record<string, unknown>,
): SiteContent {
  const content = value as unknown as Record<string, unknown>;
  const site = (
    content.site && typeof content.site === "object" ? content.site : {}
  ) as Record<string, string>;

  const defaults: Record<string, string> = {
    homeTitle: "Tumbuh Berilmu, Berakhlak, dan Cinta Al-Qur'an",
    homeDescription:
      "Kenali RA dan MTs Al-Husainy Maryam serta PAUD dan TPQ Ar-Rahman Melase, lingkungan belajar Islami untuk mendampingi tumbuh kembang anak.",
    homeBackgroundImage: "/images/home-hero.jpg",
    browserTitle: "Yayasan Husainy Maryam — RA, MTs, PAUD & TPQ Ar-Rahman",
    siteDescription:
      "Informasi Yayasan Husainy Maryam, RA dan MTs Al-Husainy Maryam serta PAUD dan TPQ Ar-Rahman Melase di Batulayar.",
    mtsHeroTitle: "",
    mtsHeroDescription: "",
    mtsHeroImage: "/images/mts-hero.jpg",
    raHeroTitle: "",
    raHeroDescription: "",
    raHeroImage: "/images/ra-hero.jpg",
    paudHeroTitle: "Belajar Ceria, Tumbuh Mandiri, Berakhlak Mulia",
    paudHeroDescription:
      "Mendampingi tumbuh kembang anak melalui kegiatan bermain yang aman, aktif, menyenangkan, dan bernilai Islami.",
    paudHeroImage: "/images/ra-hero.jpg",
    tpqHeroTitle: "Mencintai Al-Qur'an, Membiasakan Akhlak Mulia",
    tpqHeroDescription:
      "Belajar membaca Al-Qur'an secara bertahap, menghafal doa dan surat pendek, serta membiasakan ibadah dan adab sehari-hari.",
    tpqHeroImage: "/images/mts-hero.jpg",
    statsAccreditation: "B+",
    statsStudents: "0",
    statsStaff: "0",
    statsExtracurricular: "0",
    statsInstitutions: "4",
    raSummary: "",
    mtsSummary: "",
    admissionPageTitle: "Pendaftaran Peserta Didik Baru (PPDB)",
    admissionTitle: "",
    admissionDescription:
      "Silakan pilih lembaga yang sesuai untuk memperoleh informasi pendaftaran: RA atau MTs Al-Husainy Maryam, serta PAUD atau TPQ Ar-Rahman Melase.",
    logoFoundation: "/images/logo-husama.jpeg",
    logoRa: "/images/logo-ra.png",
    logoMts: "/images/logo-mts.jpg",
    logoPaud: "/images/logo-paud-ar-rahman.jpeg",
    logoTpq: "/images/logo-tpq-ar-rahman.jpeg",
    profileAbout:
      "Yayasan Husainy Maryam menaungi empat satuan pendidikan di Melase, Batulayar, Lombok Barat: RA dan MTs Al-Husainy Maryam serta PAUD dan TPQ Ar-Rahman Melase.",
    profileVision: "",
    profileMission:
      "Menyelenggarakan pendidikan Islam yang berkualitas, ramah, dan berlandaskan nilai Ahlussunnah wal Jama'ah bagi seluruh peserta didik di bawah naungan yayasan.",
    raProfile: "",
    paudProfile: "",
    tpqProfile: "",
    raVision: "",
    raMission1: "",
    raMission2: "",
    raMission3: "",
    mtsProfile: "",
    mtsVision:
      "Terwujudnya generasi Islami yang berakhlak mulia, berilmu, mandiri, disiplin, dan berprestasi.",
    mtsMission1:
      "Menyelenggarakan pembelajaran agama dan umum yang berkualitas serta seimbang.",
    mtsMission2:
      "Membiasakan membaca dan menghafal Al-Qur'an serta beribadah dengan tertib.",
    mtsMission3:
      "Mengembangkan potensi, literasi, kedisiplinan, dan kepedulian sosial peserta didik.",
    paudVision:
      "Mendampingi anak tumbuh sehat, cerdas, ceria, mandiri, dan berakhlak Islami sejak dini.",
    paudMission1:
      "Menanamkan keimanan, doa harian, dan kebiasaan berakhlak baik melalui teladan.",
    paudMission2:
      "Menghadirkan kegiatan belajar sambil bermain yang aman, aktif, dan sesuai tahap perkembangan.",
    paudMission3:
      "Mengembangkan kreativitas, kemandirian, kemampuan berkomunikasi, dan kerja sama anak.",
    tpqVision:
      "Terbentuknya generasi yang mencintai Al-Qur'an, berakhlak Islami, dan terbiasa beribadah.",
    tpqMission1:
      "Membimbing peserta didik mengenal huruf hijaiyah dan belajar membaca Al-Qur'an secara bertahap.",
    tpqMission2:
      "Membiasakan hafalan surat pendek, doa harian, dan praktik ibadah dasar.",
    tpqMission3:
      "Menumbuhkan adab belajar, akhlak terpuji, dan kecintaan untuk mempelajari Al-Qur'an.",
    contactAddress: "",
    contactWhatsapp: "",
    contactEmail: "",
    virtualTitle: "Jelajahi Virtual YAYASAN HUSAINI MARYAM",
    virtualSubtitle:
      "Geser layar untuk melihat sekeliling 360° • Klik titik hotspot untuk info & pindah ruangan",
    contentLoadError:
      "Konten belum dapat dimuat. Pastikan server Node.js berjalan.",
    newsEmptyPrefix: "Belum ada berita atau galeri untuk kategori",
    newsDetailButton: "Lihat Detail",
    modalCloseButton: "Tutup",
    newsFilterAll: "Menampilkan semua",
    newsFilterCategory: "Filter",
    ppdbRedirectTitle: "Mengarahkan ke WhatsApp Panitia PPDB",
    ppdbRedirectDescription:
      "Data pendaftaran telah disiapkan dan diarahkan ke WhatsApp.",
    ppdbOpenWhatsapp: "Buka WhatsApp",
    ppdbClose: "Tutup",
    ppdbWhatsappGreeting:
      "Assalamu'alaikum Wr. Wb. Panitia PPDB Yayasan Husainy Maryam,",
    ppdbWhatsappIntro:
      "Saya ingin mendaftarkan calon peserta didik baru dengan data berikut:",
    ppdbWhatsappClosing: "Mohon informasi tahapan selanjutnya. Terima kasih.",
    virtualLocationPrefix: "Lokasi",
    virtualLocationSeparator: "•",
    virtualDefaultSubtitle:
      "Geser layar untuk melihat sekeliling • Klik titik hotspot untuk informasi",
    virtualPause: "Jeda",
    virtualPlay: "Putar",
    studentFoundationLabel: "Peserta Didik",
    studentFoundationName: "SISWA - SISWI",
    studentRaLabel: "Peserta Didik RA",
    studentRaName: "ANAK DIDIK",
    studentPaudLabel: "Peserta Didik PAUD",
    studentPaudName: "ANAK DIDIK",
    studentTpqLabel: "Santri TPQ",
    studentTpqName: "SANTRI",
    studentMtsLabel: "Peserta Didik",
    studentMtsName: "SISWA - SISWI",
    wakaTitle: "Wakil Kepala Urusan",
  };

  const normalizedSite = { ...defaults, ...site } as Record<SiteField, string>;
  const virtualTour =
    content.virtualTour && typeof content.virtualTour === "object"
      ? (content.virtualTour as { scenes?: CmsRecord[] })
      : { scenes: [] };

  return {
    ...(content as unknown as SiteContent),
    site: normalizedSite,
    virtualTour: {
      scenes: Array.isArray(virtualTour.scenes) ? virtualTour.scenes : [],
    },
  };
}
