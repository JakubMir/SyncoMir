package com.mir.homesync.domain.shopitem;

import com.mir.homesync.domain.workspace.Workspace;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.validator.constraints.Length;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "shop_items", indexes = {
        @Index(name = "idx_shop_item_ws_sort", columnList = "workspace_id, is_bought, position, created_at")
})
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ShopItem {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    @Length(min = 1, max = 50)
    private String title;

    @Column()
    @Length(max = 100)
    private String description;

    @Column(nullable = false)
    private boolean isBought = false;

    @Column(nullable = false)
    private Double position; // For Drag & Drop

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "workspace_id", nullable = false)
    private Workspace workspace;

    @Column(name = "created_at", nullable = false, updatable = false)
    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    public ShopItem(String title, Workspace workspace, Double position) {
        this.title = title;
        this.workspace = workspace;
        this.position = position;
    }
}