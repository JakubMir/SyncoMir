INSERT INTO public.users (id, email, password_hash, name)
VALUES ('fffd85db-55c5-4620-b7eb-73191a43533e',
        'user1@mail.com',
        '$2a$10$LDrrkIkIv0mCN/QHx5bVj.MmDcJ7oiDpC4W5lnIsx4nJcWAot43pi', -- password123
        'User1'),
       ('5fdba127-ab33-4881-bcf8-096e210fe7c9',
        'user2@mail.com',
        '$2a$10$LDrrkIkIv0mCN/QHx5bVj.MmDcJ7oiDpC4W5lnIsx4nJcWAot43pi', -- password123
        'User2'),
       ('f37322c7-af35-41ad-9af0-96124155a3c8',
        'newuser@mail.com',
        '$2a$10$LDrrkIkIv0mCN/QHx5bVj.MmDcJ7oiDpC4W5lnIsx4nJcWAot43pi', -- password123
        'NewUser');

INSERT INTO public.workspaces(id, name, owner_id)
VALUES ('d5e4b42d-3065-4b4e-9a8f-76db205da41c',
        'Workspace1',
        'fffd85db-55c5-4620-b7eb-73191a43533e');

INSERT INTO public.workspace_members (workspace_id, user_id)
VALUES ('d5e4b42d-3065-4b4e-9a8f-76db205da41c', 'fffd85db-55c5-4620-b7eb-73191a43533e'),
       ('d5e4b42d-3065-4b4e-9a8f-76db205da41c', '5fdba127-ab33-4881-bcf8-096e210fe7c9');