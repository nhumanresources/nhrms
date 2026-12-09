
import { Link } from 'react-router-dom';
import { ChevronDown, Phone, GraduationCap } from 'lucide-react';

export const MobileNavItems = () => (
  <>
    <div className="px-3 py-2">
      <details className="group">
        <summary className="flex items-center text-sm font-medium cursor-pointer">
          Company <ChevronDown size={16} className="ml-1 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-2 ml-2 space-y-1 border-l-2 border-primary/20 pl-2">
          <Link to="/who-we-are" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Who Are We
          </Link>
          <Link to="/culture" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Our Culture
          </Link>
          <Link to="/partners" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Partners
          </Link>
          <Link to="/press-releases" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Press Releases
          </Link>
        </div>
      </details>
    </div>
    
    <div className="px-3 py-2">
      <details className="group">
        <summary className="flex items-center text-sm font-medium cursor-pointer">
          Our Focus <ChevronDown size={16} className="ml-1 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-2 ml-2 space-y-1 border-l-2 border-primary/20 pl-2">
          <Link to="/services" className="block px-3 py-2 text-sm font-medium hover:bg-white rounded-md transition-colors">
            All Services
          </Link>

          <div className="px-2 py-1 text-xs font-semibold text-primary/70">Talent Solutions</div>
          <Link to="/services/executive-search" className="block px-3 py-2 bg-primary/5 rounded-md font-medium text-sm transition-colors hover:bg-primary/10">
            Executive Search
            <span className="block text-[11px] text-muted-foreground">NPA Worldwide Partner</span>
          </Link>
          <Link to="/services/talent-acquisition" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Talent Acquisition
          </Link>
          <Link to="/services/performance-management" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Performance Management
          </Link>

          <div className="mt-2 px-2 py-1 text-xs font-semibold text-primary/70">Strategic Advisory</div>
          <Link to="/services/hr-advisory" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            HR Advisory
          </Link>
          <Link to="/services/organization-strategy" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Organization Strategy
          </Link>

          <div className="mt-2 px-2 py-1 text-xs font-semibold text-primary/70">HR Technology</div>
          <Link to="/services/hr-tech" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            HR Tech Solutions
          </Link>
          <Link to="/services/go-to-market" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Go-to-Market for Tech Products
          </Link>

          <div className="mt-2 px-2 py-1 text-xs font-semibold text-primary/70">Compliance & Operations</div>
          <Link to="/labour-codes" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Labour Codes
          </Link>
          <Link to="/labour-codes/readiness" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Labour Code Readiness
          </Link>
          <Link to="/services/work-study-manpower" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Work Study & Manpower Productivity
          </Link>
          <Link to="/free-hr-compliance-audit" className="block px-3 py-2.5 mt-1 bg-gradient-to-r from-secondary/10 to-accent/10 border border-secondary/30 rounded-md transition-colors">
            <span className="text-sm font-semibold text-secondary flex items-center gap-1.5">
              Free HR Compliance Audit
            </span>
            <span className="block text-[11px] text-muted-foreground">Get a no-cost compliance health check</span>
          </Link>
        </div>
      </details>
    </div>

    <div className="px-3 py-2">
      <details className="group">
        <summary className="flex items-center text-sm font-medium cursor-pointer">
          Research <ChevronDown size={16} className="ml-1 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-2 ml-2 space-y-1 border-l-2 border-primary/20 pl-2">
          <Link to="/research" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Research Papers
          </Link>
          <Link to="/case-studies" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Case Studies
          </Link>
          <Link to="/research-opportunities" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Research Opportunities
          </Link>
        </div>
      </details>
    </div>
    
    {/* Combined Learning & Careers dropdown */}
    <div className="px-3 py-2">
      <details className="group">
        <summary className="flex items-center text-sm font-medium cursor-pointer">
          Learning & Careers <ChevronDown size={16} className="ml-1 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-2 ml-2 space-y-1 border-l-2 border-primary/20 pl-2">
          {/* Learning Section */}
          <div className="px-2 py-1 text-xs font-semibold text-primary/70">Learning</div>
          <Link to="/hr-roadmap" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            HR Roadmap
          </Link>
          <Link to="/learning-solutions" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Learning Solutions
          </Link>
          
          {/* Careers Section */}
          <div className="mt-2 px-2 py-1 text-xs font-semibold text-primary/70">Careers</div>
          <Link to="/careers/internships" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Internship Opportunities
          </Link>
          <a href="https://jobs.nhrms.com/jobs/Careers" target="_blank" rel="noopener noreferrer" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Job Opportunities
          </a>
          <Link to="/resume-builder" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Free Resume Builder
          </Link>
          
          {/* Blog */}
          <div className="mt-2 px-2 py-1 text-xs font-semibold text-primary/70">Blog</div>
          <Link to="/blog" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Blog
          </Link>
        </div>
      </details>
    </div>

    {/* nHRMS Academy Section */}
    <div className="px-3 py-2">
      <details className="group">
        <summary className="flex items-center text-sm font-medium cursor-pointer text-primary">
          <GraduationCap size={16} className="mr-1" />
          Academy <ChevronDown size={16} className="ml-1 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-2 ml-2 space-y-1 border-l-2 border-primary/20 pl-2">
          <Link to="/academy" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors font-medium">
            Academy Home
          </Link>
          <Link to="/academy/courses" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            All Courses
          </Link>
          <Link to="/academy/learning-paths" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Learning Paths
          </Link>
          <Link to="/academy/resources" className="block px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
            Free Resources
          </Link>
        </div>
      </details>
    </div>

    {/* Career Edge mobile nav – Job Seekers Assistant link */}
    <a 
      href="https://careeredge.nhrms.com"
      className="mx-3 px-3 py-2 text-sm font-medium text-primary bg-primary/10 hover:bg-primary/20 rounded-md transition-colors mt-1"
      title="Career Edge – Your assistant to Job Seekers"
      target="_blank" 
      rel="noopener noreferrer"
    >
      Career Edge <span className="sr-only">(assistant to Job Seekers)</span>
    </a>
    
    <div className="border-t border-border/50 mt-3 pt-2">
      <a href="tel:+13144854747" className="flex items-center px-3 py-2 text-sm hover:bg-white rounded-md transition-colors">
        <Phone size={16} className="mr-2 text-primary" /> +1-314-485-4747
      </a>
    </div>
  </>
);
