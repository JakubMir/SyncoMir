package com.mir.homesync.auth;

public interface OAuthUserInfoProvider {
    OAuthUserInfo verifyAndFetchUser(String accessToken);

    record OAuthUserInfo(String email, String name) {}
}
