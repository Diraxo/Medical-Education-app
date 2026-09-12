import type { Category, Subcategory } from '@/types/entities';

export const categories: Category[] = [
  { id: 'cat_medical', name: 'Medical Sciences', slug: 'medical-sciences', icon: 'medkit-outline', description: 'Anatomy, physiology, pharmacology, and exam-focused medical education.', subcategoryIds: ['sub_basic_medical_sciences', 'sub_clinical_medicine', 'sub_surgical_sciences'] },
  { id: 'cat_technology', name: 'Technology', slug: 'technology', icon: 'laptop-outline', subcategoryIds: ['sub_web_dev', 'sub_mobile_dev', 'sub_data_ai'] },
  { id: 'cat_business', name: 'Business', slug: 'business', icon: 'briefcase-outline', subcategoryIds: ['sub_entrepreneurship', 'sub_finance', 'sub_marketing'] },
  { id: 'cat_languages', name: 'Languages', slug: 'languages', icon: 'chatbubbles-outline', subcategoryIds: ['sub_english', 'sub_arabic', 'sub_somali_literacy'] },
  { id: 'cat_prof_skills', name: 'Professional Skills', slug: 'professional-skills', icon: 'trending-up-outline', subcategoryIds: ['sub_communication', 'sub_leadership', 'sub_career'] },
  { id: 'cat_science', name: 'Science', slug: 'science', icon: 'flask-outline', subcategoryIds: ['sub_general_science', 'sub_health_science', 'sub_environmental_science'] },
  { id: 'cat_education', name: 'Education', slug: 'education', icon: 'school-outline', subcategoryIds: ['sub_teaching_methods', 'sub_exam_prep', 'sub_curriculum_design'] },
  { id: 'cat_personal_dev', name: 'Personal Development', slug: 'personal-development', icon: 'sparkles-outline', subcategoryIds: ['sub_productivity', 'sub_mindset', 'sub_confidence'] },
  { id: 'cat_agriculture', name: 'Agriculture & Livestock', slug: 'agriculture-livestock', icon: 'leaf-outline', subcategoryIds: ['sub_livestock', 'sub_modern_farming', 'sub_irrigation'] },
];

export const subcategories: Subcategory[] = [
  { id: 'sub_basic_medical_sciences', categoryId: 'cat_medical', name: 'Basic Medical Sciences', slug: 'basic-medical-sciences' },
  { id: 'sub_clinical_medicine', categoryId: 'cat_medical', name: 'Clinical Medicine', slug: 'clinical-medicine' },
  { id: 'sub_surgical_sciences', categoryId: 'cat_medical', name: 'Surgical Sciences', slug: 'surgical-sciences' },

  { id: 'sub_web_dev', categoryId: 'cat_technology', name: 'Web Development', slug: 'web-development' },
  { id: 'sub_mobile_dev', categoryId: 'cat_technology', name: 'Mobile Development', slug: 'mobile-development' },
  { id: 'sub_data_ai', categoryId: 'cat_technology', name: 'Data & AI', slug: 'data-ai' },

  { id: 'sub_entrepreneurship', categoryId: 'cat_business', name: 'Entrepreneurship', slug: 'entrepreneurship' },
  { id: 'sub_finance', categoryId: 'cat_business', name: 'Finance', slug: 'finance' },
  { id: 'sub_marketing', categoryId: 'cat_business', name: 'Marketing', slug: 'marketing' },

  { id: 'sub_english', categoryId: 'cat_languages', name: 'English', slug: 'english' },
  { id: 'sub_arabic', categoryId: 'cat_languages', name: 'Arabic', slug: 'arabic' },
  { id: 'sub_somali_literacy', categoryId: 'cat_languages', name: 'Somali Literacy', slug: 'somali-literacy' },

  { id: 'sub_communication', categoryId: 'cat_prof_skills', name: 'Communication', slug: 'communication' },
  { id: 'sub_leadership', categoryId: 'cat_prof_skills', name: 'Leadership', slug: 'leadership' },
  { id: 'sub_career', categoryId: 'cat_prof_skills', name: 'Career Skills', slug: 'career-skills' },

  { id: 'sub_general_science', categoryId: 'cat_science', name: 'General Science', slug: 'general-science' },
  { id: 'sub_health_science', categoryId: 'cat_science', name: 'Health Science', slug: 'health-science' },
  { id: 'sub_environmental_science', categoryId: 'cat_science', name: 'Environmental Science', slug: 'environmental-science' },

  { id: 'sub_teaching_methods', categoryId: 'cat_education', name: 'Teaching Methods', slug: 'teaching-methods' },
  { id: 'sub_exam_prep', categoryId: 'cat_education', name: 'Exam Preparation', slug: 'exam-preparation' },
  { id: 'sub_curriculum_design', categoryId: 'cat_education', name: 'Curriculum Design', slug: 'curriculum-design' },

  { id: 'sub_productivity', categoryId: 'cat_personal_dev', name: 'Productivity', slug: 'productivity' },
  { id: 'sub_mindset', categoryId: 'cat_personal_dev', name: 'Mindset', slug: 'mindset' },
  { id: 'sub_confidence', categoryId: 'cat_personal_dev', name: 'Confidence & Self-Esteem', slug: 'confidence-self-esteem' },

  { id: 'sub_livestock', categoryId: 'cat_agriculture', name: 'Livestock Management', slug: 'livestock-management' },
  { id: 'sub_modern_farming', categoryId: 'cat_agriculture', name: 'Modern Farming', slug: 'modern-farming' },
  { id: 'sub_irrigation', categoryId: 'cat_agriculture', name: 'Water & Irrigation Management', slug: 'water-irrigation-management' },
];
