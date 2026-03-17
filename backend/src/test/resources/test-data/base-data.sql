INSERT INTO public.users (id, email, password_hash, name)
VALUES ('fffd85db-55c5-4620-b7eb-73191a43533e',
        'user1@mail.com',
        '$2a$10$1r21u9FxMh/8v.AuwdFBsufBaH6XhxExPxP14fWT9m12Kbf91z3AG',
        'User1');
INSERT INTO public.users (id, email, password_hash, name)
VALUES ('5fdba127-ab33-4881-bcf8-096e210fe7c9',
        'user2@mail.com',
        '$2a$10$4F8heslB9hwsVAKMbXg2POViC21IQi5ioQ25.Hmd4IwfLmWfVYzi.',
        'User2');
INSERT INTO public.users (id, email, password_hash, name)
VALUES ('f37322c7-af35-41ad-9af0-96124155a3c8',
        'newuser@mail.com',
        '$2a$10$VQTd0Eb4jGxQrRoi9tVgfeJF6gxPaorMaeygrNjMFLFO6EnyBaku.',
        'NewUser');

INSERT INTO public.workspaces(id, name, owner_id)
VALUES ('d5e4b42d-3065-4b4e-9a8f-76db205da41c',
        'Workspace1',
        'fffd85db-55c5-4620-b7eb-73191a43533e');

INSERT INTO public.workspace_members (workspace_id, user_id)
VALUES ('d5e4b42d-3065-4b4e-9a8f-76db205da41c', 'fffd85db-55c5-4620-b7eb-73191a43533e');