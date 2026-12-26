INSERT INTO test_questions (
  test_key, level, category, question_type, question_text,
  options_json, correct_answer, explanation, points, sort_order
)
SELECT 'a1-basics', 'A1', 'Grammar', 'multiple_choice',
       'Which sentence is correct?',
       '["He is a student.","He are a student.","He am a student."]',
       'He is a student.',
       '"He is" is the correct form for the third-person singular.',
       1, 1
WHERE NOT EXISTS (
  SELECT 1 FROM test_questions WHERE test_key = 'a1-basics' AND sort_order = 1
);

INSERT INTO test_questions (
  test_key, level, category, question_type, question_text,
  options_json, correct_answer, explanation, points, sort_order
)
SELECT 'a1-basics', 'A1', 'Grammar', 'multiple_choice',
       'What is the plural of "book"?',
       '["bookes","books","book"]',
       'books',
       'Add -s to make most regular nouns plural.',
       1, 2
WHERE NOT EXISTS (
  SELECT 1 FROM test_questions WHERE test_key = 'a1-basics' AND sort_order = 2
);

INSERT INTO test_questions (
  test_key, level, category, question_type, question_text,
  options_json, correct_answer, explanation, points, sort_order
)
SELECT 'a1-basics', 'A1', 'Vocabulary', 'multiple_choice',
       'What does "happy" mean in Turkish?',
       '["mutlu","üzgün","yorgun"]',
       'mutlu',
       '"Happy" means "mutlu" in Turkish.',
       1, 3
WHERE NOT EXISTS (
  SELECT 1 FROM test_questions WHERE test_key = 'a1-basics' AND sort_order = 3
);

INSERT INTO test_questions (
  test_key, level, category, question_type, question_text,
  options_json, correct_answer, explanation, points, sort_order
)
SELECT 'a1-basics', 'A1', 'Grammar', 'true_false',
       'The sentence "I am from Turkey" is correct.',
       '["True","False"]',
       'True',
       '"I am from Turkey" is a correct sentence.',
       1, 4
WHERE NOT EXISTS (
  SELECT 1 FROM test_questions WHERE test_key = 'a1-basics' AND sort_order = 4
);

INSERT INTO test_questions (
  test_key, level, category, question_type, question_text,
  options_json, correct_answer, explanation, points, sort_order
)
SELECT 'a1-basics', 'A1', 'Vocabulary', 'fill_blank',
       'Complete: I drink ___ every morning.',
       '["tea","book","car"]',
       'tea',
       '"Tea" is a common morning drink.',
       1, 5
WHERE NOT EXISTS (
  SELECT 1 FROM test_questions WHERE test_key = 'a1-basics' AND sort_order = 5
);

INSERT INTO test_questions (
  test_key, level, category, question_type, question_text,
  options_json, correct_answer, explanation, points, sort_order
)
SELECT 'b1-basics', 'B1', 'Grammar', 'multiple_choice',
       'Choose the correct present perfect sentence.',
       '["I have finished my homework.","I finished have my homework.","I am finish my homework."]',
       'I have finished my homework.',
       'Present perfect uses "have/has + past participle".',
       2, 1
WHERE NOT EXISTS (
  SELECT 1 FROM test_questions WHERE test_key = 'b1-basics' AND sort_order = 1
);

INSERT INTO test_questions (
  test_key, level, category, question_type, question_text,
  options_json, correct_answer, explanation, points, sort_order
)
SELECT 'b1-basics', 'B1', 'Vocabulary', 'multiple_choice',
       'Which word is closest to "important"?',
       '["significant","tiny","ordinary"]',
       'significant',
       '"Significant" is a close synonym of "important".',
       2, 2
WHERE NOT EXISTS (
  SELECT 1 FROM test_questions WHERE test_key = 'b1-basics' AND sort_order = 2
);

INSERT INTO test_questions (
  test_key, level, category, question_type, question_text,
  options_json, correct_answer, explanation, points, sort_order
)
SELECT 'b1-basics', 'B1', 'Reading', 'multiple_choice',
       'The text says "She arrived early". What does this mean?',
       '["She came before the expected time.","She came late.","She did not come."]',
       'She came before the expected time.',
       '"Early" means before the expected time.',
       2, 3
WHERE NOT EXISTS (
  SELECT 1 FROM test_questions WHERE test_key = 'b1-basics' AND sort_order = 3
);
