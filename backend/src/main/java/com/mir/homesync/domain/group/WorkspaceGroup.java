package com.mir.homesync.domain.group;

import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.workspace.Workspace;
import jakarta.persistence.*;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "workspace_groups")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class WorkspaceGroup {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    @Size(max = 50)
    private String name;

    @Size(max = 50)
    private String icon;

    @Size(max = 50)
    private String color;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(nullable = false)
    private boolean shared = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    @CreationTimestamp
    private Instant createdAt;

    @ManyToMany
    @JoinTable(
            name = "workspace_group_workspaces",
            joinColumns = @JoinColumn(name = "group_id"),
            inverseJoinColumns = @JoinColumn(name = "workspace_id")
    )
    private Set<Workspace> workspaces = new HashSet<>();

    public WorkspaceGroup(String name, User owner) {
        this.name = name;
        this.owner = owner;
    }

    public boolean isOwnedBy(UUID userId) {
        return userId != null && this.owner != null && userId.equals(this.owner.getId());
    }
}
