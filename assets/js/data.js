/*!
 * CV-Explore shared sample data.
 * - Browser: available as window.CVX_DATA (used as offline fallback)
 * - Node: backend/seed/data.js is a copy used to seed MongoDB
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CVX_DATA = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const daysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString();

  const jobs = [
    { title: 'Software Engineer (Full Stack)', company: 'NextGen Tech Ltd.', location: 'Dhaka', type: 'Full-time', workMode: 'Hybrid', category: 'IT & Software', experience: 'Mid', salaryMin: 120000, salaryMax: 220000, skills: ['JavaScript', 'Node.js', 'React', 'MongoDB'], description: 'Build and maintain scalable web applications using the MERN stack. Work with product and design teams to ship features that serve thousands of technicians.', verified: true, postedAt: daysAgo(1) },
    { title: 'Project Associate', company: 'Green Horizon Foundation', location: 'Dhaka', type: 'Contract', workMode: 'On-site', category: 'NGO & Development', experience: 'Entry', salaryMin: 150000, salaryMax: 270000, skills: ['Project Management', 'Reporting', 'MS Excel'], description: 'Support project planning, monitoring and reporting for development programs. Coordinate with partners and government stakeholders.', verified: true, postedAt: daysAgo(2) },
    { title: 'Administrative Assistant (Systems & Logistics)', company: 'Global Work Alliance', location: 'Dhaka', type: 'Full-time', workMode: 'On-site', category: 'Administration', experience: 'Mid', salaryMin: 90000, salaryMax: 140000, skills: ['Procurement', 'Logistics', 'ERP'], description: 'Manage administrative systems, logistics and procurement processes for the country office.', verified: true, postedAt: daysAgo(3) },
    { title: 'Frontend Developer (React)', company: 'PayFlow Bangladesh', location: 'Dhaka', type: 'Full-time', workMode: 'Hybrid', category: 'IT & Software', experience: 'Mid', salaryMin: 100000, salaryMax: 180000, skills: ['React', 'TypeScript', 'Tailwind CSS'], description: 'Craft fast, accessible user interfaces for one of the largest mobile payment platforms in the country.', verified: true, postedAt: daysAgo(1) },
    { title: 'Digital Marketing Executive', company: 'ShopNest BD', location: 'Dhaka', type: 'Full-time', workMode: 'On-site', category: 'Marketing & Sales', experience: 'Entry', salaryMin: 40000, salaryMax: 65000, skills: ['SEO', 'Facebook Ads', 'Google Analytics'], description: 'Plan and run paid and organic campaigns, analyze performance and optimize conversion across channels.', verified: true, postedAt: daysAgo(4) },
    { title: 'Senior Accountant', company: 'Rural Uplift Society', location: 'Dhaka', type: 'Full-time', workMode: 'On-site', category: 'Accounting & Finance', experience: 'Senior', salaryMin: 80000, salaryMax: 120000, skills: ['IFRS', 'Tally', 'Audit'], description: 'Lead monthly closing, statutory reporting and audit coordination for regional programs.', verified: true, postedAt: daysAgo(6) },
    { title: 'UI/UX Designer', company: 'RideOn Digital', location: 'Remote', type: 'Full-time', workMode: 'Remote', category: 'Design & Creative', experience: 'Mid', salaryMin: 80000, salaryMax: 150000, skills: ['Figma', 'User Research', 'Prototyping'], description: 'Design delightful experiences for riders, merchants and drivers. Run usability tests and own the design system.', verified: true, postedAt: daysAgo(2) },
    { title: 'Data Analyst', company: 'Nexa Telecom', location: 'Dhaka', type: 'Full-time', workMode: 'Hybrid', category: 'IT & Software', experience: 'Mid', salaryMin: 110000, salaryMax: 170000, skills: ['SQL', 'Python', 'Power BI'], description: 'Turn customer and network data into insights that drive product and commercial decisions.', verified: true, postedAt: daysAgo(5) },
    { title: 'HR Executive', company: 'Meghna Industries', location: 'Gazipur', type: 'Full-time', workMode: 'On-site', category: 'HR & Admin', experience: 'Entry', salaryMin: 35000, salaryMax: 50000, skills: ['Recruitment', 'Payroll', 'Labour Law'], description: 'Handle end-to-end recruitment, onboarding and employee relations for the manufacturing unit.', verified: true, postedAt: daysAgo(7) },
    { title: 'Sales Officer', company: 'Padma Consumer Goods', location: 'Chattogram', type: 'Full-time', workMode: 'On-site', category: 'Marketing & Sales', experience: 'Entry', salaryMin: 25000, salaryMax: 40000, skills: ['Field Sales', 'Negotiation', 'CRM'], description: 'Drive distributor sales, achieve monthly targets and build relationships with retailers in your territory.', verified: false, postedAt: daysAgo(3) },
    { title: 'DevOps Engineer', company: 'CodeCraft Solutions', location: 'Dhaka', type: 'Full-time', workMode: 'Hybrid', category: 'IT & Software', experience: 'Senior', salaryMin: 180000, salaryMax: 300000, skills: ['AWS', 'Docker', 'Kubernetes', 'CI/CD'], description: 'Automate infrastructure, improve reliability and build CI/CD pipelines for enterprise clients.', verified: true, postedAt: daysAgo(2) },
    { title: 'Content Writer (English)', company: 'LearnHub Academy', location: 'Remote', type: 'Part-time', workMode: 'Remote', category: 'Design & Creative', experience: 'Entry', salaryMin: 20000, salaryMax: 35000, skills: ['Copywriting', 'SEO Writing', 'Research'], description: 'Write engaging educational content, blogs and social posts for millions of learners.', verified: true, postedAt: daysAgo(1) },
    { title: 'Medical Officer', company: 'CityCare Hospital', location: 'Dhaka', type: 'Full-time', workMode: 'On-site', category: 'Healthcare', experience: 'Mid', salaryMin: 70000, salaryMax: 110000, skills: ['MBBS', 'Patient Care', 'Emergency'], description: 'Provide clinical care in the emergency department and coordinate with consultants.', verified: true, postedAt: daysAgo(8) },
    { title: 'Supply Chain Officer', company: 'Karnaphuli Foods Ltd.', location: 'Chattogram', type: 'Full-time', workMode: 'On-site', category: 'Supply Chain', experience: 'Mid', salaryMin: 90000, salaryMax: 140000, skills: ['SAP', 'Demand Planning', 'Inventory'], description: 'Plan supply, manage inventory and work with suppliers to keep the factory running efficiently.', verified: true, postedAt: daysAgo(4) },
    { title: 'Customer Support Executive', company: 'TripEase BD', location: 'Dhaka', type: 'Full-time', workMode: 'On-site', category: 'Customer Service', experience: 'Entry', salaryMin: 22000, salaryMax: 30000, skills: ['Communication', 'CRM', 'Problem Solving'], description: 'Help customers via phone, chat and email; resolve issues quickly and professionally.', verified: false, postedAt: daysAgo(2) },
    { title: 'Mobile App Developer (Flutter)', company: 'FreshCart', location: 'Dhaka', type: 'Full-time', workMode: 'Hybrid', category: 'IT & Software', experience: 'Mid', salaryMin: 90000, salaryMax: 160000, skills: ['Flutter', 'Dart', 'REST API'], description: 'Build and ship features for our grocery delivery app used by hundreds of thousands of families.', verified: true, postedAt: daysAgo(3) },
    { title: 'Graphic Designer', company: 'Nakshi Crafts', location: 'Dhaka', type: 'Full-time', workMode: 'On-site', category: 'Design & Creative', experience: 'Entry', salaryMin: 30000, salaryMax: 50000, skills: ['Photoshop', 'Illustrator', 'Branding'], description: 'Create visual assets for campaigns, stores and social media aligned with the brand identity.', verified: true, postedAt: daysAgo(9) },
    { title: 'Business Development Manager', company: 'Jamuna Connect', location: 'Dhaka', type: 'Full-time', workMode: 'On-site', category: 'Marketing & Sales', experience: 'Senior', salaryMin: 200000, salaryMax: 320000, skills: ['B2B Sales', 'Partnerships', 'Strategy'], description: 'Lead enterprise partnerships and grow B2B revenue for digital services.', verified: true, postedAt: daysAgo(5) },
  ];

  const templates = [
    { id: 'classic-navy', name: 'Classic Professional', layout: 'classic', color: '#0b2e6b', photo: false, columns: 'single', category: 'ATS', tags: ['ATS', 'Top Picks'], description: 'Clean single-column layout that every ATS reads perfectly.' },
    { id: 'modern-band', name: 'Modern Band', layout: 'modern', color: '#ff6a00', photo: true, columns: 'double', category: 'Modern', tags: ['Top Picks', 'Modern'], description: 'Bold colored header with a two-column body.' },
    { id: 'sidebar-pro', name: 'Sidebar Pro', layout: 'sidebar', color: '#1e3a5f', photo: true, columns: 'double', category: 'Modern', tags: ['Top Picks', 'Experienced'], description: 'Colored sidebar for skills and contacts, ideal for experienced professionals.' },
    { id: 'centered-elegant', name: 'Centered Elegant', layout: 'centered', color: '#0f766e', photo: false, columns: 'single', category: 'ATS', tags: ['ATS', 'Fresher'], description: 'Symmetric, elegant and very easy to scan.' },
    { id: 'minimal-serif', name: 'Minimal Serif', layout: 'minimal', color: '#111827', photo: false, columns: 'single', category: 'Simple', tags: ['Simple', 'ATS'], description: 'Minimal serif design for academic and executive roles.' },
    { id: 'classic-photo', name: 'Classic with Photo', layout: 'classic', color: '#7c3aed', photo: true, columns: 'single', category: 'Creative', tags: ['Creative', 'Fresher'], description: 'Single-column layout with a profile photo.' },
    { id: 'sidebar-orange', name: 'Sidebar Sunset', layout: 'sidebar', color: '#c2410c', photo: true, columns: 'double', category: 'Creative', tags: ['Creative'], description: 'Warm sidebar design for creative roles.' },
    { id: 'modern-teal', name: 'Modern Teal', layout: 'modern', color: '#0e7490', photo: false, columns: 'double', category: 'Modern', tags: ['Modern', 'Experienced'], description: 'Modern header band without photo, great for tech roles.' },
    { id: 'centered-navy', name: 'Executive Centered', layout: 'centered', color: '#0b2e6b', photo: false, columns: 'single', category: 'Simple', tags: ['Experienced', 'ATS'], description: 'Executive look with a centered header.' },
  ];

  const plans = [
    { id: 'free', name: 'Free', badge: 'Free plan', prices: { monthly: 0, quarterly: 0, yearly: 0 }, note: 'Valid forever', features: ['1 ATS CV check per day', 'Access to basic templates', 'Basic CV sections', 'Download as PDF (with branding)', 'Job search & alerts'], cta: 'Start for free' },
    { id: 'pro', name: 'Pro', badge: 'Most popular', featured: true, prices: { monthly: 499, quarterly: 1199, yearly: 3999 }, note: 'Best for active job seekers', features: ['Unlimited ATS CV checks', 'All premium templates', 'Job description keyword match', 'Auto-fix & content suggestions', 'No branding on PDF', 'Unlimited CVs & cover letters'], cta: 'Get Pro' },
    { id: 'expert', name: 'Expert', badge: 'Done for you', prices: { monthly: 1999, quarterly: 4999, yearly: 14999 }, note: 'CV customized by experts', features: ['Everything in Pro', '1-on-1 CV review by an HR expert', 'Full CV rewrite & customization', 'LinkedIn profile optimization', 'Delivery within 48 hours', 'Priority support'], cta: 'Hire an expert' },
  ];

  const experts = [
    { name: 'Nusrat Jahan', title: 'Senior HR Business Partner', company: '12 yrs in FMCG', years: 12, rating: 4.9, reviews: 214, specialties: ['FMCG', 'Management Trainee', 'HR'], initials: 'NJ', color: '#0b2e6b' },
    { name: 'Tanvir Ahmed', title: 'Tech Recruiter', company: '8 yrs in tech hiring', years: 8, rating: 4.8, reviews: 176, specialties: ['Software', 'Data', 'DevOps'], initials: 'TA', color: '#ff6a00' },
    { name: 'Farhana Rahman', title: 'Career Coach & CV Writer', company: 'Certified (CPRW)', years: 10, rating: 4.9, reviews: 302, specialties: ['NGO', 'Development', 'Fresh Graduates'], initials: 'FR', color: '#0e7490' },
    { name: 'Mahmud Hasan', title: 'Talent Acquisition Lead', company: '11 yrs in telecom', years: 11, rating: 4.7, reviews: 158, specialties: ['Telecom', 'Sales', 'Leadership'], initials: 'MH', color: '#7c3aed' },
  ];

  const sampleResume = {
    personal: { fullName: 'Ayesha Rahman', title: 'Frontend Developer', email: 'ayesha.rahman@gmail.com', phone: '+880 1711-223344', location: 'Dhaka, Bangladesh', linkedin: 'linkedin.com/in/ayesha-rahman', website: 'github.com/ayesha', photo: '' },
    summary: 'Frontend developer with 4+ years of experience building fast, accessible web apps with React and Tailwind CSS. Improved page speed by 45% and led UI for products used by 2M+ users.',
    experience: [
      { role: 'Frontend Developer', company: 'PayFlow Bangladesh', location: 'Dhaka', start: 'Jan 2022', end: 'Present', bullets: ['Led the redesign of the merchant dashboard, increasing weekly active users by 30%', 'Reduced bundle size by 40% through code-splitting and lazy loading', 'Mentored 4 junior developers and introduced code review standards'] },
      { role: 'Junior Web Developer', company: 'CodeCraft Solutions', location: 'Dhaka', start: 'Jun 2020', end: 'Dec 2021', bullets: ['Built 12+ responsive client websites with React and Node.js', 'Automated UI tests, cutting regression bugs by 25%'] },
    ],
    education: [{ degree: 'B.Sc. in Computer Science & Engineering', school: 'University of Dhaka', start: '2016', end: '2020', details: 'CGPA 3.72 / 4.00' }],
    skills: ['JavaScript', 'React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'REST API', 'Git', 'Figma'],
    languages: ['Bangla (Native)', 'English (Fluent)'],
    certifications: ['Meta Front-End Developer Certificate (2023)'],
    projects: [{ name: 'Job Tracker App', description: 'Kanban-style job application tracker used by 3,000+ students.' }],
  };

  const faqs = [
    { q: 'What is an ATS CV checker?', a: 'An Applicant Tracking System (ATS) is software that companies use to filter CVs. Our checker reads your CV the same way an ATS does and shows which parts are missing, unreadable or weak — so you can fix them before applying.' },
    { q: 'How do I check my CV score?', a: 'Upload your CV (PDF or DOCX, up to 2 MB) on the home page. In a few seconds you get a score out of 100 with a detailed list of passed checks and issues to fix.' },
    { q: 'How do I improve my CV score?', a: 'Follow the suggestions in your report: add missing sections, quantify achievements, use action verbs and add keywords from the job description. Use “Auto-fix” to correct common issues instantly, then re-analyze.' },
    { q: 'What is a good ATS score?', a: 'A score of 80+ means your CV is well-optimized. 60–79 is fair but can be improved. Below 60 means the ATS may reject or misread your CV.' },
    { q: 'Can an ATS read PDFs?', a: 'Yes — modern ATS can read text-based PDFs. Scanned PDFs or CVs saved as images cannot be read. Our checker tells you if your file is readable.' },
    { q: 'Can an ATS read a CV with columns, icons or charts?', a: 'Many ATS struggle with tables, multiple columns, icons and skill charts. For the safest result choose one of our “ATS” templates with a single-column layout.' },
    { q: 'Is my data safe?', a: 'Yes. Your CV is analyzed securely. We never share your data with third parties, and you can delete your saved analyses at any time from your dashboard.' },
    { q: 'How does the expert CV customization work?', a: 'Choose an expert from our pool, upload your CV and the target job. A certified HR expert rewrites and customizes your CV and delivers it within 48 hours.' },
  ];

  return { jobs, templates, plans, experts, sampleResume, faqs };
});
