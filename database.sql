-- Hotel Liliath database schema and seed data (MySQL 8.0+).
-- The schema mirrors the current room booking, membership, payment, and ballroom flows.
-- Run against a new/empty database; CREATE TABLE IF NOT EXISTS does not migrate legacy tables.

CREATE TABLE IF NOT EXISTS pengguna (
    uid VARCHAR(128) PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    display_name VARCHAR(150),
    photo_url VARCHAR(1000),
    points INT NOT NULL DEFAULT 0,
    lifetime_points INT NOT NULL DEFAULT 0,
    total_spending DECIMAL(14,2) NOT NULL DEFAULT 0,
    total_bookings INT NOT NULL DEFAULT 0,
    tier ENUM('bronze', 'silver', 'gold', 'platinum') NOT NULL DEFAULT 'bronze',
    vouchers JSON NOT NULL,
    used_vouchers JSON NOT NULL,
    points_history JSON NOT NULL,
    redeemed_rewards JSON NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel (
    hotel_id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(100) NOT NULL UNIQUE,
    nama_hotel VARCHAR(150) NOT NULL,
    alamat VARCHAR(500) NOT NULL,
    kota VARCHAR(100) NOT NULL,
    kode_pos VARCHAR(10),
    deskripsi TEXT,
    rating DECIMAL(3,2) NOT NULL DEFAULT 4.90,
    email VARCHAR(254),
    no_telp VARCHAR(30),
    whatsapp VARCHAR(30),
    instagram VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tipe_kamar (
    slug VARCHAR(100) NOT NULL PRIMARY KEY,
    nama_kamar VARCHAR(100) NOT NULL,
    kategori VARCHAR(50) NOT NULL,
    harga_per_malam DECIMAL(14,2) NOT NULL,
    harga_sarapan_per_orang DECIMAL(12,2) NOT NULL,
    luas_kamar_m2 DECIMAL(7,2) NOT NULL,
    tipe_tempat_tidur VARCHAR(100) NOT NULL,
    kapasitas INT UNSIGNED NOT NULL,
    rentang_lantai VARCHAR(20) NOT NULL,
    deskripsi TEXT NOT NULL,
    foto VARCHAR(1000) NOT NULL,
    fasilitas JSON NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kamar (
    kamar_id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    hotel_id INT UNSIGNED NOT NULL,
    tipe_kamar_slug VARCHAR(100) NOT NULL,
    nomor_kamar VARCHAR(10) NOT NULL,
    lantai SMALLINT UNSIGNED NOT NULL,
    status ENUM('tersedia', 'terisi', 'maintenance') NOT NULL DEFAULT 'tersedia',
    UNIQUE KEY uq_kamar_hotel_nomor (hotel_id, nomor_kamar),
    KEY idx_kamar_type_status (tipe_kamar_slug, status),
    CONSTRAINT fk_kamar_hotel FOREIGN KEY (hotel_id)
        REFERENCES hotel(hotel_id) ON DELETE CASCADE,
    CONSTRAINT fk_kamar_tipe FOREIGN KEY (tipe_kamar_slug)
        REFERENCES tipe_kamar(slug) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fasilitas_hotel (
    fasilitas_id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    hotel_id INT UNSIGNED NOT NULL,
    nama_fasilitas VARCHAR(120) NOT NULL,
    deskripsi TEXT NOT NULL,
    foto VARCHAR(1000),
    UNIQUE KEY uq_fasilitas_hotel_nama (hotel_id, nama_fasilitas),
    CONSTRAINT fk_fasilitas_hotel FOREIGN KEY (hotel_id)
        REFERENCES hotel(hotel_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reservasi (
    reservasi_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    kode_booking VARCHAR(40) NOT NULL UNIQUE,
    user_uid VARCHAR(128),
    hotel_id INT UNSIGNED NOT NULL,
    tipe_kamar_slug VARCHAR(100) NOT NULL,
    nomor_kamar VARCHAR(10) NOT NULL,
    lantai SMALLINT UNSIGNED NOT NULL,
    nama_pemesan VARCHAR(150) NOT NULL,
    email_pemesan VARCHAR(254) NOT NULL,
    telepon_pemesan VARCHAR(30) NOT NULL,
    preferensi_kamar VARCHAR(100),
    tipe_tempat_tidur VARCHAR(100),
    opsi_sarapan VARCHAR(30) NOT NULL DEFAULT 'tanpa-sarapan',
    harga_sarapan DECIMAL(14,2) NOT NULL DEFAULT 0,
    tanggal_checkin DATE NOT NULL,
    tanggal_checkout DATE NOT NULL,
    jumlah_malam SMALLINT UNSIGNED NOT NULL,
    jumlah_tamu SMALLINT UNSIGNED NOT NULL,
    total_harga DECIMAL(14,2) NOT NULL,
    permintaan_khusus TEXT,
    addons JSON NOT NULL,
    harga_addons DECIMAL(14,2) NOT NULL DEFAULT 0,
    events JSON NOT NULL,
    harga_events DECIMAL(14,2) NOT NULL DEFAULT 0,
    kode_voucher VARCHAR(40),
    diskon_voucher DECIMAL(14,2) NOT NULL DEFAULT 0,
    rewards_digunakan JSON NOT NULL,
    diskon_reward DECIMAL(14,2) NOT NULL DEFAULT 0,
    poin_diperoleh INT UNSIGNED NOT NULL DEFAULT 0,
    status VARCHAR(40) NOT NULL DEFAULT 'confirmed',
    status_pembayaran VARCHAR(40) NOT NULL DEFAULT 'Belum Dibayar',
    tenggat_pembayaran DATETIME,
    dibayar_pada DATETIME,
    email_konfirmasi_terkirim BOOLEAN NOT NULL DEFAULT FALSE,
    dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_reservasi_user (user_uid),
    KEY idx_reservasi_tanggal (tanggal_checkin, tanggal_checkout),
    KEY idx_reservasi_kamar_tanggal (hotel_id, tipe_kamar_slug, nomor_kamar, tanggal_checkin, tanggal_checkout),
    CONSTRAINT fk_reservasi_pengguna FOREIGN KEY (user_uid)
        REFERENCES pengguna(uid) ON DELETE SET NULL,
    CONSTRAINT fk_reservasi_hotel FOREIGN KEY (hotel_id)
        REFERENCES hotel(hotel_id) ON DELETE RESTRICT,
    CONSTRAINT fk_reservasi_tipe_kamar FOREIGN KEY (tipe_kamar_slug)
        REFERENCES tipe_kamar(slug) ON UPDATE CASCADE,
    CONSTRAINT chk_reservasi_tanggal CHECK (tanggal_checkout > tanggal_checkin),
    CONSTRAINT chk_reservasi_malam CHECK (jumlah_malam > 0),
    CONSTRAINT chk_reservasi_tamu CHECK (jumlah_tamu > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pembayaran (
    pembayaran_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    reservasi_id BIGINT UNSIGNED NOT NULL,
    jumlah_bayar DECIMAL(14,2) NOT NULL,
    metode_pembayaran VARCHAR(40) NOT NULL,
    penyedia_pembayaran VARCHAR(40) NOT NULL,
    referensi_pembayaran VARCHAR(100),
    status_pembayaran VARCHAR(40) NOT NULL DEFAULT 'Menunggu Pembayaran',
    tenggat_pembayaran DATETIME,
    dibayar_pada DATETIME,
    dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_pembayaran_reservasi (reservasi_id),
    CONSTRAINT fk_pembayaran_reservasi FOREIGN KEY (reservasi_id)
        REFERENCES reservasi(reservasi_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS voucher (
    kode_voucher VARCHAR(40) NOT NULL PRIMARY KEY,
    nama_voucher VARCHAR(100),
    tipe_diskon ENUM('percent', 'fixed') NOT NULL,
    nilai_diskon DECIMAL(12,2) NOT NULL,
    minimum_belanja DECIMAL(14,2) NOT NULL DEFAULT 0,
    minimum_tier ENUM('bronze', 'silver', 'gold', 'platinum'),
    khusus_member BOOLEAN NOT NULL DEFAULT FALSE,
    berlaku_sampai DATE,
    deskripsi VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ballroom (
    slug VARCHAR(100) NOT NULL PRIMARY KEY,
    nama_ballroom VARCHAR(120) NOT NULL,
    lantai VARCHAR(30) NOT NULL,
    luas VARCHAR(30) NOT NULL,
    kapasitas INT UNSIGNED NOT NULL,
    harga_sewa DECIMAL(14,2) NOT NULL,
    foto VARCHAR(1000) NOT NULL,
    deskripsi TEXT NOT NULL,
    fasilitas JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reservasi_ballroom (
    reservasi_ballroom_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    kode VARCHAR(40) NOT NULL UNIQUE,
    user_uid VARCHAR(128) NOT NULL,
    ballroom_slug VARCHAR(100) NOT NULL,
    nama_pemesan VARCHAR(150) NOT NULL,
    email_pemesan VARCHAR(254) NOT NULL,
    telepon_pemesan VARCHAR(30) NOT NULL,
    jenis_acara VARCHAR(100) NOT NULL,
    tanggal_acara DATE NOT NULL,
    jam_mulai TIME NOT NULL,
    jam_selesai TIME NOT NULL,
    jumlah_tamu INT UNSIGNED NOT NULL,
    paket_catering VARCHAR(100) NOT NULL,
    nama_dekorasi VARCHAR(100) NOT NULL,
    nama_audio_visual VARCHAR(100) NOT NULL,
    permintaan_khusus TEXT,
    harga_ruangan DECIMAL(14,2) NOT NULL,
    harga_catering DECIMAL(14,2) NOT NULL,
    harga_dekorasi DECIMAL(14,2) NOT NULL,
    harga_audio_visual DECIMAL(14,2) NOT NULL,
    estimasi_total DECIMAL(14,2) NOT NULL,
    harga_final DECIMAL(14,2) NOT NULL DEFAULT 0,
    catatan_admin TEXT,
    url_pembayaran VARCHAR(1000),
    status VARCHAR(50) NOT NULL DEFAULT 'Menunggu Konfirmasi Admin',
    status_pembayaran VARCHAR(50) NOT NULL DEFAULT 'Belum Dibayar',
    metode_pembayaran VARCHAR(40),
    penyedia_pembayaran VARCHAR(40),
    referensi_pembayaran VARCHAR(100),
    tenggat_pembayaran DATETIME,
    disetujui_pada DATETIME,
    dibayar_pada DATETIME,
    email_admin_terkirim BOOLEAN NOT NULL DEFAULT FALSE,
    email_pelanggan_terkirim BOOLEAN NOT NULL DEFAULT FALSE,
    status_provider_email_admin SMALLINT UNSIGNED,
    teks_provider_email_admin TEXT,
    status_provider_email_pelanggan SMALLINT UNSIGNED,
    teks_provider_email_pelanggan TEXT,
    error_email_admin JSON,
    error_email_pelanggan JSON,
    email_admin_terkirim_pada DATETIME,
    email_pelanggan_terkirim_pada DATETIME,
    percobaan_email_terakhir_pada DATETIME,
    dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_ballroom_user (user_uid),
    KEY idx_ballroom_tanggal (ballroom_slug, tanggal_acara, jam_mulai, jam_selesai),
    CONSTRAINT fk_reservasi_ballroom_pengguna FOREIGN KEY (user_uid)
        REFERENCES pengguna(uid) ON DELETE RESTRICT,
    CONSTRAINT fk_reservasi_ballroom_tipe FOREIGN KEY (ballroom_slug)
        REFERENCES ballroom(slug) ON UPDATE CASCADE,
    CONSTRAINT chk_ballroom_jam CHECK (jam_selesai > jam_mulai),
    CONSTRAINT chk_ballroom_tamu CHECK (jumlah_tamu > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS newsletter (
    newsletter_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    subscribed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO hotel (
    slug, nama_hotel, alamat, kota, kode_pos, deskripsi, rating, email, no_telp, whatsapp, instagram
) VALUES (
    'hotel-liliath',
    'Hotel Liliath',
    'Jl. Pangeran Jayakarta No. 88, Jakarta Selatan',
    'Jakarta',
    '12190',
    'Hotel Liliath adalah destinasi mewah yang menggabungkan kemewahan modern dengan keanggunan klasik, layanan premium, dan fasilitas kelas dunia.',
    4.90,
    'reservation@hotelliliath.com',
    '021-5555-6666',
    '6281234567890',
    '@hotelliliath'
)
ON DUPLICATE KEY UPDATE hotel_id = LAST_INSERT_ID(hotel_id);

SET @hotel_id = LAST_INSERT_ID();

INSERT INTO tipe_kamar (
    slug, nama_kamar, kategori, harga_per_malam, harga_sarapan_per_orang,
    luas_kamar_m2, tipe_tempat_tidur, kapasitas, rentang_lantai,
    deskripsi, foto, fasilitas
) VALUES
('deluxe-room', 'Deluxe Room', 'Deluxe', 850000, 150000, 45, '1 King Bed', 2, '5-10',
 'Kamar elegan dan nyaman dengan pencahayaan hangat, ruang istirahat yang lega, serta pemandangan kota.',
 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&q=75&w=1200',
 JSON_ARRAY('WiFi berkecepatan tinggi', 'AC individual', 'Smart TV 43 inci', 'Coffee & tea maker', 'Minibar', 'Kamar mandi modern', 'Meja kerja', 'Brankas', 'Room service')),
('deluxe-twin', 'Deluxe Twin', 'Deluxe', 900000, 150000, 45, '2 Single Beds', 2, '5-8',
 'Pilihan ideal untuk teman perjalanan atau rekan kerja dengan dua tempat tidur terpisah.',
 'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&q=75&w=1200',
 JSON_ARRAY('WiFi berkecepatan tinggi', 'AC individual', '2 Smart TV', 'Coffee & tea maker', 'Minibar', 'Kamar mandi modern', 'Meja kerja', 'Brankas', 'Room service')),
('superior-deluxe', 'Superior Deluxe', 'Deluxe', 1100000, 175000, 55, '1 King Bed', 2, '8-12',
 'Deluxe yang lebih luas dengan area duduk tambahan, bathtub modern, dan pemandangan kota.',
 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&q=75&w=1200',
 JSON_ARRAY('WiFi berkecepatan tinggi', 'AC individual', 'Smart TV 50 inci', 'Coffee & tea maker', 'Minibar', 'Bathtub', 'Area duduk', 'Meja kerja', 'Brankas')),
('executive-suite', 'Executive Suite', 'Executive', 1500000, 200000, 75, '1 King Bed', 3, '12-18',
 'Suite eksklusif dengan ruang tamu terpisah, interior premium, dan layanan prioritas.',
 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&q=75&w=1200',
 JSON_ARRAY('WiFi berkecepatan tinggi', 'TV 55 inci', 'Nespresso machine', 'Minibar premium', 'Bathtub', 'Ruang tamu terpisah', 'Meja kerja', 'Brankas', 'Room service 24 jam')),
('executive-family', 'Executive Family', 'Executive', 2200000, 200000, 90, '1 King + 2 Single', 4, '12-18',
 'Kamar luas khusus keluarga dengan zona tidur terpisah dan ruang untuk berkumpul.',
 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&q=75&w=1200',
 JSON_ARRAY('WiFi berkecepatan tinggi', '2 Smart TV', 'PlayStation', 'Minibar', 'Bathtub', 'Ruang keluarga', 'Extra bedding', 'Akses kolam renang')),
('junior-suite', 'Junior Suite', 'Executive', 1800000, 200000, 65, '1 King Bed', 3, '15-18',
 'Suite kompak dengan area lounge elegan, minibar lengkap, dan city view dari lantai tinggi.',
 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&q=75&w=1200',
 JSON_ARRAY('WiFi berkecepatan tinggi', 'Smart TV', 'Nespresso machine', 'Minibar', 'Bathtub', 'Area lounge', 'Meja kerja', 'Brankas')),
('honeymoon-suite', 'Honeymoon Suite', 'Honeymoon', 2800000, 250000, 85, '1 Super King', 2, '18-20',
 'Suite romantis dengan suasana pribadi, welcome amenities, jacuzzi, dan pengalaman pasangan eksklusif.',
 'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&q=75&w=1200',
 JSON_ARRAY('WiFi berkecepatan tinggi', 'Smart TV', 'Jacuzzi', 'Champagne welcome', 'Romantic turndown', 'Minibar premium', 'Couple spa credit', 'Butler on request')),
('presidential-suite', 'Presidential Suite', 'Presidential', 3500000, 250000, 150, '2 King Beds', 4, '20-24',
 'Suite mewah dengan ruang tamu luas, jacuzzi pribadi, private bar, dan layanan butler 24 jam.',
 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&q=75&w=1200',
 JSON_ARRAY('WiFi berkecepatan tinggi', '2 Smart TV', 'Jacuzzi pribadi', 'Private bar', 'Ruang tamu', 'Dining area', 'Walk-in closet', 'Layanan butler 24 jam')),
('royal-presidential', 'Royal Presidential', 'Presidential', 5500000, 300000, 200, '2 King Beds', 6, '22-25',
 'Kemewahan royal dengan private dining room, sauna pribadi, dan layanan personal lengkap.',
 'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&q=75&w=1200',
 JSON_ARRAY('WiFi berkecepatan tinggi', 'Private dining room', 'Jacuzzi', 'Sauna pribadi', 'Private bar', '2 kamar tidur utama', 'Private chef', 'Airport limousine')),
('ambassador-suite', 'Ambassador Suite', 'Presidential', 4500000, 250000, 180, '1 Super King', 4, '20-24',
 'Suite diplomat dengan private terrace, ruang kerja dan meeting terpisah, serta privasi tinggi.',
 'https://images.unsplash.com/photo-1560448204-603b3fc33ddc?auto=format&q=75&w=1200',
 JSON_ARRAY('WiFi berkecepatan tinggi', 'Private terrace', 'Meeting room', 'Home office', 'Jacuzzi', 'Private bar', 'Walk-in closet', 'Layanan butler')),
('sky-penthouse', 'Sky Penthouse', 'Penthouse', 15000000, 300000, 350, '3 King Beds', 8, '28-29',
 'Penthouse eksklusif berlantai ganda dengan private pool, rooftop lounge, private theater, dan panorama kota.',
 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&q=75&w=1200',
 JSON_ARRAY('Private infinity pool', '360 city view', 'Private theater', 'Dapur lengkap', 'Private chef', 'Jacuzzi', 'Lift privat', 'Butler pribadi')),
('royal-penthouse', 'Royal Penthouse', 'Penthouse', 35000000, 300000, 500, '4 King Beds', 12, '30',
 'Pengalaman tinggal paling eksklusif dengan private pool, spa pribadi, dan tim staf personal 24 jam.',
 'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&q=75&w=1200',
 JSON_ARRAY('Private rooftop pool', 'Helipad access', 'Private spa', 'Ballroom mini', 'Private chef', 'Wine cellar', '4 kamar tidur utama', '5 personal staff'))
ON DUPLICATE KEY UPDATE
    nama_kamar = VALUES(nama_kamar),
    kategori = VALUES(kategori),
    harga_per_malam = VALUES(harga_per_malam),
    harga_sarapan_per_orang = VALUES(harga_sarapan_per_orang),
    luas_kamar_m2 = VALUES(luas_kamar_m2),
    tipe_tempat_tidur = VALUES(tipe_tempat_tidur),
    kapasitas = VALUES(kapasitas),
    rentang_lantai = VALUES(rentang_lantai),
    deskripsi = VALUES(deskripsi),
    foto = VALUES(foto),
    fasilitas = VALUES(fasilitas);

INSERT INTO kamar (hotel_id, tipe_kamar_slug, nomor_kamar, lantai)
SELECT @hotel_id, inventory.tipe_kamar_slug, inventory.nomor_kamar, inventory.lantai
FROM (
    SELECT 'deluxe-room' AS tipe_kamar_slug, '501' AS nomor_kamar, 5 AS lantai UNION ALL
    SELECT 'deluxe-room', '502', 5 UNION ALL SELECT 'deluxe-room', '503', 5 UNION ALL
    SELECT 'deluxe-room', '601', 6 UNION ALL SELECT 'deluxe-room', '602', 6 UNION ALL SELECT 'deluxe-room', '603', 6 UNION ALL
    SELECT 'deluxe-room', '701', 7 UNION ALL SELECT 'deluxe-room', '702', 7 UNION ALL SELECT 'deluxe-room', '703', 7 UNION ALL
    SELECT 'deluxe-room', '801', 8 UNION ALL SELECT 'deluxe-room', '802', 8 UNION ALL SELECT 'deluxe-room', '803', 8 UNION ALL
    SELECT 'deluxe-room', '901', 9 UNION ALL SELECT 'deluxe-room', '902', 9 UNION ALL SELECT 'deluxe-room', '903', 9 UNION ALL
    SELECT 'deluxe-room', '1001', 10 UNION ALL SELECT 'deluxe-room', '1002', 10 UNION ALL SELECT 'deluxe-room', '1003', 10 UNION ALL
    SELECT 'deluxe-twin', '504', 5 UNION ALL SELECT 'deluxe-twin', '505', 5 UNION ALL
    SELECT 'deluxe-twin', '604', 6 UNION ALL SELECT 'deluxe-twin', '605', 6 UNION ALL
    SELECT 'deluxe-twin', '704', 7 UNION ALL SELECT 'deluxe-twin', '705', 7 UNION ALL
    SELECT 'deluxe-twin', '804', 8 UNION ALL SELECT 'deluxe-twin', '805', 8 UNION ALL
    SELECT 'superior-deluxe', '806', 8 UNION ALL SELECT 'superior-deluxe', '807', 8 UNION ALL
    SELECT 'superior-deluxe', '906', 9 UNION ALL SELECT 'superior-deluxe', '907', 9 UNION ALL
    SELECT 'superior-deluxe', '1004', 10 UNION ALL SELECT 'superior-deluxe', '1005', 10 UNION ALL
    SELECT 'superior-deluxe', '1101', 11 UNION ALL SELECT 'superior-deluxe', '1102', 11 UNION ALL
    SELECT 'superior-deluxe', '1201', 12 UNION ALL SELECT 'superior-deluxe', '1202', 12 UNION ALL
    SELECT 'executive-suite', '1301', 13 UNION ALL SELECT 'executive-suite', '1302', 13 UNION ALL
    SELECT 'executive-suite', '1401', 14 UNION ALL SELECT 'executive-suite', '1402', 14 UNION ALL
    SELECT 'executive-suite', '1501', 15 UNION ALL SELECT 'executive-suite', '1502', 15 UNION ALL
    SELECT 'executive-suite', '1601', 16 UNION ALL SELECT 'executive-suite', '1602', 16 UNION ALL
    SELECT 'executive-suite', '1701', 17 UNION ALL SELECT 'executive-suite', '1702', 17 UNION ALL
    SELECT 'executive-suite', '1801', 18 UNION ALL SELECT 'executive-suite', '1802', 18 UNION ALL
    SELECT 'executive-family', '1303', 13 UNION ALL SELECT 'executive-family', '1403', 14 UNION ALL
    SELECT 'executive-family', '1503', 15 UNION ALL SELECT 'executive-family', '1603', 16 UNION ALL
    SELECT 'executive-family', '1703', 17 UNION ALL SELECT 'executive-family', '1803', 18 UNION ALL
    SELECT 'junior-suite', '1504', 15 UNION ALL SELECT 'junior-suite', '1505', 15 UNION ALL
    SELECT 'junior-suite', '1604', 16 UNION ALL SELECT 'junior-suite', '1605', 16 UNION ALL
    SELECT 'junior-suite', '1704', 17 UNION ALL SELECT 'junior-suite', '1705', 17 UNION ALL
    SELECT 'junior-suite', '1804', 18 UNION ALL SELECT 'junior-suite', '1805', 18 UNION ALL
    SELECT 'honeymoon-suite', '1806', 18 UNION ALL SELECT 'honeymoon-suite', '1807', 18 UNION ALL
    SELECT 'honeymoon-suite', '1901', 19 UNION ALL SELECT 'honeymoon-suite', '1902', 19 UNION ALL
    SELECT 'honeymoon-suite', '2001', 20 UNION ALL SELECT 'honeymoon-suite', '2002', 20 UNION ALL
    SELECT 'presidential-suite', '2101', 21 UNION ALL SELECT 'presidential-suite', '2102', 21 UNION ALL
    SELECT 'presidential-suite', '2201', 22 UNION ALL SELECT 'presidential-suite', '2202', 22 UNION ALL
    SELECT 'presidential-suite', '2301', 23 UNION ALL SELECT 'presidential-suite', '2302', 23 UNION ALL
    SELECT 'presidential-suite', '2401', 24 UNION ALL SELECT 'presidential-suite', '2402', 24 UNION ALL
    SELECT 'royal-presidential', '2203', 22 UNION ALL SELECT 'royal-presidential', '2303', 23 UNION ALL
    SELECT 'royal-presidential', '2403', 24 UNION ALL SELECT 'royal-presidential', '2501', 25 UNION ALL
    SELECT 'ambassador-suite', '2103', 21 UNION ALL SELECT 'ambassador-suite', '2104', 21 UNION ALL
    SELECT 'ambassador-suite', '2204', 22 UNION ALL SELECT 'ambassador-suite', '2304', 23 UNION ALL
    SELECT 'ambassador-suite', '2404', 24 UNION ALL SELECT 'ambassador-suite', '2502', 25 UNION ALL
    SELECT 'sky-penthouse', '2801', 28 UNION ALL SELECT 'sky-penthouse', '2901', 29 UNION ALL
    SELECT 'royal-penthouse', '3001', 30
) AS inventory
JOIN tipe_kamar ON tipe_kamar.slug = inventory.tipe_kamar_slug
ON DUPLICATE KEY UPDATE
    tipe_kamar_slug = VALUES(tipe_kamar_slug),
    lantai = VALUES(lantai);

INSERT INTO fasilitas_hotel (hotel_id, nama_fasilitas, deskripsi, foto) VALUES
(@hotel_id, 'Infinity Rooftop Pool', 'Kolam renang rooftop dengan pemandangan kota Jakarta, poolside bar, dan cabana pribadi.', 'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?w=800'),
(@hotel_id, 'Liliath Spa & Wellness', 'Spa dengan sauna, steam room, jacuzzi, dan berbagai treatment wellness.', 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800'),
(@hotel_id, 'Fine Dining Restaurant', 'Restoran dengan menu fusion Asia-Eropa dan wine cellar premium.', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800'),
(@hotel_id, 'Sky Bar & Lounge', 'Bar eksklusif dengan wine, cocktail, live jazz, dan pemandangan kota.', 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=800'),
(@hotel_id, 'Fitness Center 24/7', 'Gym modern dengan peralatan lengkap serta kelas yoga dan pilates.', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800'),
(@hotel_id, 'Business Center & Meeting Rooms', 'Ruang meeting dengan teknologi presentasi dan high-speed internet.', 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800'),
(@hotel_id, 'Concierge Service Premium', 'Layanan concierge 24/7 untuk reservasi, city tour, dan kebutuhan tamu.', 'https://images.unsplash.com/photo-1556740738-b6a63e27c4df?w=800'),
(@hotel_id, 'Valet Parking', 'Layanan valet parking dengan area parkir aman dan luas.', 'https://images.unsplash.com/photo-1590674899484-d5640e854abe?w=800')
ON DUPLICATE KEY UPDATE deskripsi = VALUES(deskripsi), foto = VALUES(foto);

INSERT INTO ballroom (slug, nama_ballroom, lantai, luas, kapasitas, harga_sewa, foto, deskripsi, fasilitas) VALUES
('grand-ballroom', 'Grand Ballroom', 'Lantai 1', '1.000 m²', 1000, 25000000,
 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&q=75&w=1200',
 'Ruang utama Hotel Liliath untuk pernikahan, gala dinner, konferensi, dan acara berskala besar.',
 JSON_ARRAY('Panggung utama', 'Proyektor & layar LED', 'Sound system', 'Lighting panggung', 'Ruang rias', 'Backstage', 'Catering area', 'Parkir tamu')),
('crystal-ballroom', 'Crystal Ballroom', 'Lantai 2', '500 m²', 500, 15000000,
 'https://images.unsplash.com/photo-1507504031003-b417219a0fde?auto=format&q=75&w=1200',
 'Ballroom elegan untuk pernikahan intimate, ulang tahun premium, seminar, dan anniversary.',
 JSON_ARRAY('Panggung modular', 'Sound system', 'Lighting panggung', 'Ruang rias', 'Catering area', 'Parkir tamu')),
('sky-ballroom', 'Sky Ballroom', 'Lantai 28', '350 m²', 300, 12000000,
 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&q=75&w=1200',
 'Ballroom bertema skyline dengan pemandangan kota untuk acara eksklusif dan gathering premium.',
 JSON_ARRAY('Panggung modular', 'Sound system', 'LED screen', 'Lighting dekoratif', 'Ruang rias', 'Private lounge'))
ON DUPLICATE KEY UPDATE
    nama_ballroom = VALUES(nama_ballroom),
    lantai = VALUES(lantai),
    luas = VALUES(luas),
    kapasitas = VALUES(kapasitas),
    harga_sewa = VALUES(harga_sewa),
    foto = VALUES(foto),
    deskripsi = VALUES(deskripsi),
    fasilitas = VALUES(fasilitas);

INSERT INTO voucher (
    kode_voucher, nama_voucher, tipe_diskon, nilai_diskon, minimum_belanja,
    minimum_tier, khusus_member, berlaku_sampai, deskripsi
) VALUES
('FLASH10', 'Flash Sale', 'percent', 0.10, 0, NULL, FALSE, NULL, 'Diskon 10% untuk semua kamar'),
('NEWYEAR2027', 'New Year 2027', 'percent', 0.12, 0, NULL, FALSE, '2027-01-31', 'Promo Tahun Baru 2027'),
('WELCOME20', 'Welcome Member', 'percent', 0.20, 0, NULL, TRUE, NULL, 'Voucher selamat datang untuk member baru'),
('MEMBER10', 'Silver Member', 'percent', 0.10, 0, 'silver', TRUE, NULL, 'Diskon khusus Silver Member ke atas'),
('GOLD15', 'Gold Member', 'percent', 0.15, 0, 'gold', TRUE, NULL, 'Diskon khusus Gold Member ke atas'),
('PLATINUM20', 'Platinum Member', 'percent', 0.20, 0, 'platinum', TRUE, NULL, 'Diskon khusus Platinum Member'),
('LOYAL15', 'Loyal Customer', 'percent', 0.15, 5000000, NULL, TRUE, NULL, 'Diskon 15% setelah spending Rp 5 juta'),
('VIP20', 'VIP Customer', 'percent', 0.20, 10000000, NULL, TRUE, NULL, 'Diskon 20% setelah spending Rp 10 juta'),
('ELITE25', 'Elite Customer', 'percent', 0.25, 25000000, NULL, TRUE, NULL, 'Diskon 25% setelah spending Rp 25 juta'),
('SUPREME30', 'Supreme Customer', 'percent', 0.30, 50000000, NULL, TRUE, NULL, 'Diskon 30% setelah spending Rp 50 juta'),
('CASHBACK100K', 'Cashback Rp 100.000', 'fixed', 100000, 2000000, NULL, TRUE, NULL, 'Potongan Rp 100.000 untuk booking minimal Rp 2 juta')
ON DUPLICATE KEY UPDATE
    nama_voucher = VALUES(nama_voucher),
    tipe_diskon = VALUES(tipe_diskon),
    nilai_diskon = VALUES(nilai_diskon),
    minimum_belanja = VALUES(minimum_belanja),
    minimum_tier = VALUES(minimum_tier),
    khusus_member = VALUES(khusus_member),
    berlaku_sampai = VALUES(berlaku_sampai),
    deskripsi = VALUES(deskripsi);
