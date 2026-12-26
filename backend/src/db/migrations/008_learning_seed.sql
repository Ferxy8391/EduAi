INSERT INTO lessons (level, category, title, description, content, sort_order, estimated_minutes)
SELECT 'A1', 'Grammar', 'Am / Is / Are', 'Temel to be kullanımı',
       'I am a student. You are happy. He is from Turkey.',
       1, 10
WHERE NOT EXISTS (
  SELECT 1 FROM lessons WHERE level = 'A1' AND category = 'Grammar'
    AND title = 'Am / Is / Are'
);

INSERT INTO lessons (level, category, title, description, content, sort_order, estimated_minutes)
SELECT 'A1', 'Reading', 'My Morning', 'Basit okuma metni',
       'Every morning, I wake up at 7. I drink tea and eat breakfast.',
       2, 12
WHERE NOT EXISTS (
  SELECT 1 FROM lessons WHERE level = 'A1' AND category = 'Reading'
    AND title = 'My Morning'
);

INSERT INTO lessons (level, category, title, description, content, sort_order, estimated_minutes)
SELECT 'B1', 'Grammar', 'Present Perfect', 'Present Perfect zamanı',
       'I have finished my homework. She has visited London.',
       1, 15
WHERE NOT EXISTS (
  SELECT 1 FROM lessons WHERE level = 'B1' AND category = 'Grammar'
    AND title = 'Present Perfect'
);

INSERT INTO vocabulary (
  word, turkish_meaning, example_sentence, example_translation,
  pronunciation, category, level
)
SELECT 'important', 'önemli', 'This is an important lesson.',
       'Bu önemli bir ders.', '/ɪmˈpɔːrtənt/', 'Academic', 'A1'
WHERE NOT EXISTS (
  SELECT 1 FROM vocabulary WHERE word = 'important' AND level = 'A1'
);

INSERT INTO vocabulary (
  word, turkish_meaning, example_sentence, example_translation,
  pronunciation, category, level
)
SELECT 'experience', 'deneyim', 'I have experience in English learning.',
       'İngilizce öğrenme deneyimim var.', '/ɪkˈspɪəriəns/', 'General', 'B1'
WHERE NOT EXISTS (
  SELECT 1 FROM vocabulary WHERE word = 'experience' AND level = 'B1'
);
