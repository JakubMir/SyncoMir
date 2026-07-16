package com.mir.homesync.domain.shopitem.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.mir.homesync.domain.shopitem.ShopItem;
import com.mir.homesync.utils.response.ResponseDto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ShopItemResponse implements ResponseDto {
    @NotNull
    private UUID id;

    @NotBlank
    private String title;

    private String description;

    @JsonProperty("isBought")
    private boolean isBought;

    @NotNull
    private Double position;

    private Instant createdAt;

    public ShopItemResponse(ShopItem item){
        this.id = item.getId();
        this.title = item.getTitle();
        this.description = item.getDescription();
        this.isBought = item.isBought();
        this.position = item.getPosition();
        this.createdAt = item.getCreatedAt();
    }
}
