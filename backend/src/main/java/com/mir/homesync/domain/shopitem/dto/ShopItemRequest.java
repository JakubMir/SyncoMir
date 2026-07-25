package com.mir.homesync.domain.shopitem.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ShopItemRequest {

    @NotBlank
    @Size(min = 1, max = 50)
    private String title;

    @Size(max = 100)
    private String description;

    @JsonProperty("isBought")
    private boolean isBought;

    private Double position;
}
