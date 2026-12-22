CREATE TYPE user_role AS ENUM (
    'STUDENT',
    'ADMIN'
);

CREATE TYPE assignment_scope AS ENUM (
    'ALL_STUDENTS',
    'SELECTED_GROUPS'
);

CREATE TABLE users(
    id UUID PRIMARY kEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL,
    email VARCHAR(80) NOT NULL,
    password VARCHAR(50) NOT NULL,
    role user_role NOT NULL DEFAULT 'STUDENT',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE groups(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL,
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_group_creator
    FOREIGN KEY (created_by)
    REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TABLE group_members(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID NOT NULL,
    student_id UUID NOT NULL,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_group
	FOREIGN KEY (group_id)
    REFERENCES groups(id)
    ON DELETE CASCADE,

    CONSTRAINT fk_student
	FOREIGN KEY (student_id)
    REFERENCES users(id)
    ON DELETE CASCADE,

    CONSTRAINT unique_group_member
    UNIQUE (group_id, student_id)
);

CREATE TABLE assignments(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(20) NOT NULL,
    description text NOT NULL,
    due_date TIMESTAMPTZ NOT NULL,
    one_drive_link TEXT NOT NULL,
    assignment_scope assignment_scope NOT NULL DEFAULT 'ALL_STUDENTS',
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_assignment_creator
        FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE RESTRICT
);

CREATE TABLE assignment_groups(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID NOT NULL,
    group_id UUID NOT NULL,

    CONSTRAINT fk_assignment
        FOREIGN KEY (assignment_id)
        REFERENCES assignments(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_assigned_group
        FOREIGN KEY (group_id)
        REFERENCES groups(id)
        ON DELETE CASCADE,

    CONSTRAINT unique_assignment_group
        UNIQUE (assignment_id, group_id)
);

CREATE TABLE submission_confirmations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID NOT NULL,
    group_id UUID NOT NULL,
    student_id UUID NOT NULL,
    is_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    confirmed_at TIMESTAMPTZ,

    CONSTRAINT fk_submission_assignment
        FOREIGN KEY (assignment_id)
        REFERENCES assignments(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_submission_group
        FOREIGN KEY (group_id)
        REFERENCES groups(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_submission_student
        FOREIGN KEY (student_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT unique_submission_confirmation
        UNIQUE (assignment_id, group_id, student_id),

    CONSTRAINT valid_confirmation_timestamp
        CHECK (
            (is_confirmed = FALSE AND confirmed_at IS NULL)
            OR
            (is_confirmed = TRUE AND confirmed_at IS NOT NULL)
        )
);

CREATE INDEX idx_group_members_student
ON group_members(student_id);
CREATE INDEX idx_assignment_groups_group
ON assignment_groups(group_id);
CREATE INDEX idx_submissions_student
ON submission_confirmations(student_id);
CREATE INDEX idx_submissions_group
ON submission_confirmations(group_id);