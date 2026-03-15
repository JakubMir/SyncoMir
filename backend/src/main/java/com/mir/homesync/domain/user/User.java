package com.mir.homesync.domain.user;

import com.mir.homesync.domain.workspace.Workspace;
import jakarta.persistence.*;
import lombok.*;

import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    private String name = "";

    @ManyToMany(mappedBy = "members")
    private Set<Workspace> workspaces = new HashSet<>();

    public User(String email, String passwordHash){
        this.email = email;
        this.passwordHash = passwordHash;
        this.workspaces = new HashSet<>();
    }

    public User(String email, String passwordHash, String name){
        this(email, passwordHash);
        this.name = name;
    }
}
