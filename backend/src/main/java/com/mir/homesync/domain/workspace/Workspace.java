package com.mir.homesync.domain.workspace;

import com.mir.homesync.domain.user.User;
import jakarta.persistence.*;
import jakarta.validation.constraints.Size;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "workspaces")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Workspace {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    @Size(max = 50)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    private String icon;

    private String color;

    @Column(name = "created_at", nullable = false, updatable = false)
    @CreationTimestamp
    private Instant createdAt;

    // Joining table between User and Workspace
    @ManyToMany
    @JoinTable(name = "workspace_members", joinColumns = @JoinColumn(name = "workspace_id"), inverseJoinColumns = @JoinColumn(name = "user_id"))
    private Set<User> members = new HashSet<>();

    public void addMember(User user) {
        this.members.add(user);
        user.getWorkspaces().add(this);
    }

    public void removeMember(User user) {
        this.members.remove(user);
        user.getWorkspaces().remove(this);
    }

    public boolean isOwnedBy(UUID userId) {
        return userId != null && this.owner != null && userId.equals(this.owner.getId());
    }

    public boolean hasMember(UUID userId) {
        return userId != null && this.members.stream().anyMatch(member -> userId.equals(member.getId()));
    }

    public Workspace(String name, User owner){
        this.name = name;
        this.owner = owner;
        this.addMember(owner);
    }

}
