package com.mir.homesync.utils;

import java.util.UUID;

public class TestConstants {
    // --- AUTH CONSTANTS ---
    public static final String TEST_PASSWORD = "password123";

    public static final String TEST_PASSWORD_HASH = "$2a$10$LDrrkIkIv0mCN/QHx5bVj.MmDcJ7oiDpC4W5lnIsx4nJcWAot43pi";

    public static final String TEST_GOOGLE_ACC_EMAIL = "frozenbarbie@gmail.com";

    public static final String TEST_GOOGLE_ACC_NAME = "Ice Princess";

    // --- SEED DATA CONSTANTS (from base-data.sql) ---

    // Workspaces
    public static final String SEED_WS1_ID = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";
    public static final UUID SEED_WS1_UUID = UUID.fromString(SEED_WS1_ID);

    // User 1 (Owner of WS1)
    public static final String SEED_USER1_ID = "fffd85db-55c5-4620-b7eb-73191a43533e";
    public static final UUID SEED_USER1_UUID = UUID.fromString(SEED_USER1_ID);
    public static final String SEED_USER1_EMAIL = "user1@mail.com";

    // User 2 (Member of WS1)
    public static final String SEED_USER2_ID = "5fdba127-ab33-4881-bcf8-096e210fe7c9";
    public static final UUID SEED_USER2_UUID = UUID.fromString(SEED_USER2_ID);
    public static final String SEED_USER2_EMAIL = "user2@mail.com";

    // New User (Not a member of WS1 yet)
    public static final String SEED_NON_MEMBER_ID = "f37322c7-af35-41ad-9af0-96124155a3c8";
    public static final UUID SEED_NON_MEMBER_UUID = UUID.fromString(SEED_NON_MEMBER_ID);
    public static final String SEED_NON_MEMBER_EMAIL = "newuser@mail.com";
}