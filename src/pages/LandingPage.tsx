import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import {
  BarChart3,
  GitBranch,
  Zap,
  Users,
  TrendingUp,
  CheckCircle2,
  ArrowRight,
  Star,
  Target,
  Brain,
  Lock,
  Sparkles,
  Code2,
  Activity,
  Shield,
  ChevronRight,
  Play,
} from 'lucide-react'
import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useRef } from 'react'

const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
}

const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.6 } },
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
}

const scaleIn = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.5 } },
}

// Floating gradient orbs for background
function GradientOrbs() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-violet-500/30 to-fuchsia-500/30 rounded-full blur-3xl" />
      <div className="absolute top-1/2 -left-40 w-96 h-96 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-full blur-3xl" />
      <div className="absolute -bottom-40 right-1/3 w-80 h-80 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 rounded-full blur-3xl" />
    </div>
  )
}

// Header Component
function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div className="mx-4 mt-4">
        <div className="max-w-7xl mx-auto px-6 py-3 rounded-2xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-slate-200/50 dark:border-slate-700/50 shadow-lg shadow-slate-900/5">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-violet-600 to-indigo-600 rounded-xl blur-sm opacity-50 group-hover:opacity-75 transition-opacity" />
                <div className="relative h-10 w-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg">
                  <BarChart3 className="h-5 w-5 text-white" />
                </div>
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
                SQDIS
              </span>
            </Link>
            
            <nav className="hidden md:flex items-center gap-1">
              {['Features', 'How it Works', 'Pricing'].map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase().replace(/\s+/g, '-')}`}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                >
                  {item}
                </a>
              ))}
            </nav>
            
            <div className="flex items-center gap-3">
              <Link to="/login">
                <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
                  Sign in
                </Button>
              </Link>
              <Link to="/register">
                <Button size="sm" className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 shadow-lg shadow-violet-500/25">
                  Get Started
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

// Hero Section
function HeroSection() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '30%'])
  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0])

  return (
    <section ref={ref} className="relative min-h-screen pt-32 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <GradientOrbs />
      
      {/* Grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#8882_1px,transparent_1px),linear-gradient(to_bottom,#8882_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_110%)]" />
      
      <motion.div style={{ y, opacity }} className="relative max-w-7xl mx-auto">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={staggerContainer}
          className="text-center max-w-4xl mx-auto"
        >
          {/* Badge */}
          <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-violet-500/10 to-indigo-500/10 border border-violet-500/20 mb-8">
            <Sparkles className="h-4 w-4 text-violet-600" />
            <span className="text-sm font-medium text-violet-700 dark:text-violet-300">
              AI-Powered Code Intelligence
            </span>
            <ChevronRight className="h-4 w-4 text-violet-600" />
          </motion.div>
          
          {/* Main headline */}
          <motion.h1 variants={fadeInUp} className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight">
            <span className="text-slate-900 dark:text-white">Ship </span>
            <span className="relative">
              <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Better Code
              </span>
              <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 12" fill="none">
                <path d="M2 10C50 4 100 2 150 6C200 10 250 4 298 8" stroke="url(#gradient)" strokeWidth="3" strokeLinecap="round"/>
                <defs>
                  <linearGradient id="gradient" x1="0" y1="0" x2="300" y2="0">
                    <stop stopColor="#7c3aed"/>
                    <stop offset="1" stopColor="#4f46e5"/>
                  </linearGradient>
                </defs>
              </svg>
            </span>
            <span className="text-slate-900 dark:text-white">, Faster</span>
          </motion.h1>
          
          <motion.p variants={fadeInUp} className="mt-8 text-xl sm:text-2xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            SQDIS uses machine learning to analyze your commits, measure developer quality, and help engineering teams build exceptional software.
          </motion.p>
          
          {/* CTA buttons */}
          <motion.div variants={fadeInUp} className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register">
              <Button size="lg" className="h-14 px-8 text-base bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 shadow-xl shadow-violet-500/25 hover:shadow-violet-500/40 transition-all">
                Start Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <a href="#how-it-works">
              <Button variant="outline" size="lg" className="h-14 px-8 text-base border-2 hover:bg-slate-50 dark:hover:bg-slate-800">
                <Play className="mr-2 h-5 w-5" />
                Watch Demo
              </Button>
            </a>
          </motion.div>
          
          {/* Trust indicators */}
          <motion.div variants={fadeInUp} className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-4 text-sm text-slate-500">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              <span>No credit card required</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              <span>14-day free trial</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              <span>Cancel anytime</span>
            </div>
          </motion.div>
        </motion.div>

        {/* Dashboard Preview */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="mt-20 relative"
        >
          {/* Glow effect */}
          <div className="absolute -inset-4 bg-gradient-to-r from-violet-500/20 via-indigo-500/20 to-purple-500/20 rounded-3xl blur-2xl" />
          
          <div className="relative rounded-2xl border border-slate-200/50 dark:border-slate-700/50 shadow-2xl overflow-hidden bg-slate-900">
            {/* Browser chrome */}
            <div className="flex items-center gap-2 px-4 py-3 bg-slate-800/80 border-b border-slate-700/50">
              <div className="flex gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                <div className="w-3 h-3 rounded-full bg-green-500/80" />
              </div>
              <div className="flex-1 flex justify-center">
                <div className="px-4 py-1 rounded-lg bg-slate-700/50 text-xs text-slate-400">
                  app.sqdis.io/dashboard
                </div>
              </div>
            </div>
            
            {/* Dashboard content */}
            <div className="p-6 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800">
              <div className="grid grid-cols-4 gap-4 mb-6">
                {[
                  { label: 'Software Quality Score', value: '87.4', change: '+2.3%', color: 'from-emerald-500 to-teal-500', icon: Activity },
                  { label: 'Commits Today', value: '142', change: '+18%', color: 'from-blue-500 to-cyan-500', icon: GitBranch },
                  { label: 'Active Developers', value: '24', change: '+3', color: 'from-violet-500 to-purple-500', icon: Users },
                  { label: 'Code Coverage', value: '94%', change: '+1.2%', color: 'from-amber-500 to-orange-500', icon: Shield },
                ].map((stat, i) => (
                  <div key={i} className="relative group">
                    <div className={cn('absolute inset-0 bg-gradient-to-r opacity-10 rounded-xl', stat.color)} />
                    <div className="relative bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 hover:border-slate-600/50 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-slate-400">{stat.label}</span>
                        <stat.icon className="h-4 w-4 text-slate-500" />
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className={cn('text-2xl font-bold bg-gradient-to-r bg-clip-text text-transparent', stat.color)}>
                          {stat.value}
                        </span>
                        <span className="text-xs text-emerald-400">{stat.change}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Chart area */}
              <div className="h-48 bg-slate-800/30 rounded-xl border border-slate-700/50 flex items-end justify-center p-4">
                <div className="flex items-end gap-3 h-full w-full max-w-lg">
                  {[35, 55, 40, 70, 50, 85, 65, 80, 55, 90, 70, 85].map((h, i) => (
                    <motion.div
                      key={i}
                      initial={{ height: 0 }}
                      animate={{ height: `${h}%` }}
                      transition={{ delay: 0.8 + i * 0.05, duration: 0.5 }}
                      className="flex-1 bg-gradient-to-t from-violet-600 to-indigo-500 rounded-t-md opacity-80 hover:opacity-100 transition-opacity"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </section>
  )
}

// Logos Section
function LogosSection() {
  const logos = ['GitHub', 'GitLab', 'Bitbucket', 'Jira', 'Slack', 'VS Code']
  
  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 border-y border-slate-200/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-900/50">
      <div className="max-w-7xl mx-auto">
        <p className="text-center text-sm font-medium text-slate-500 dark:text-slate-400 mb-8">
          INTEGRATES WITH YOUR FAVORITE TOOLS
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
          {logos.map((logo) => (
            <div key={logo} className="text-2xl font-bold text-slate-300 dark:text-slate-600 hover:text-slate-400 dark:hover:text-slate-500 transition-colors">
              {logo}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// Features Section
function FeaturesSection() {
  const features = [
    {
      icon: Brain,
      title: 'ML-Powered Quality Scores',
      description: 'Our AI analyzes every commit to generate Software Quality Scores based on code complexity, patterns, and best practices.',
      gradient: 'from-violet-500 to-purple-500',
    },
    {
      icon: TrendingUp,
      title: 'Track Progress Over Time',
      description: 'Visualize how your team improves sprint over sprint with detailed trend analysis and historical comparisons.',
      gradient: 'from-blue-500 to-cyan-500',
    },
    {
      icon: Users,
      title: 'Team & Individual Insights',
      description: 'Get actionable insights at every level—from organization-wide metrics to individual developer performance.',
      gradient: 'from-emerald-500 to-teal-500',
    },
    {
      icon: GitBranch,
      title: 'GitHub Integration',
      description: 'Connect your repositories in seconds. We analyze commits, PRs, and code reviews automatically.',
      gradient: 'from-orange-500 to-amber-500',
    },
    {
      icon: Target,
      title: 'Goal Setting & Alerts',
      description: 'Set quality targets and get notified when metrics drop below thresholds or when developers need support.',
      gradient: 'from-pink-500 to-rose-500',
    },
    {
      icon: Code2,
      title: 'Code Pattern Analysis',
      description: 'Identify recurring patterns, anti-patterns, and opportunities for improvement across your codebase.',
      gradient: 'from-indigo-500 to-blue-500',
    },
  ]

  return (
    <section id="features" className="py-24 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <GradientOrbs />
      
      <div className="relative max-w-7xl mx-auto">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          variants={staggerContainer}
          className="text-center mb-16"
        >
          <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-violet-500/10 border border-violet-500/20 mb-6">
            <Zap className="h-4 w-4 text-violet-600" />
            <span className="text-sm font-medium text-violet-700 dark:text-violet-300">Powerful Features</span>
          </motion.div>
          
          <motion.h2 variants={fadeInUp} className="text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white">
            Everything You Need to
            <span className="block bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-transparent">
              Ship Quality Code
            </span>
          </motion.h2>
          
          <motion.p variants={fadeInUp} className="mt-6 text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            Stop guessing about code quality. Get data-driven insights that help your team improve continuously.
          </motion.p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          variants={staggerContainer}
          className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {features.map((feature, index) => (
            <motion.div
              key={index}
              variants={scaleIn}
              className="group relative"
            >
              <div className={cn('absolute inset-0 bg-gradient-to-r opacity-0 group-hover:opacity-10 rounded-2xl transition-opacity duration-300', feature.gradient)} />
              <div className="relative p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-300 h-full">
                <div className={cn('h-14 w-14 rounded-xl bg-gradient-to-r flex items-center justify-center mb-6 shadow-lg', feature.gradient)}>
                  <feature.icon className="h-7 w-7 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-3">{feature.title}</h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{feature.description}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}


// How It Works Section
function HowItWorksSection() {
  const steps = [
    {
      step: '01',
      title: 'Connect Your GitHub',
      description: 'Link your GitHub organization with one click. We support both public and private repositories with secure OAuth.',
      icon: GitBranch,
    },
    {
      step: '02',
      title: 'We Analyze Your Code',
      description: 'Our ML models analyze commits, calculate quality scores, and identify patterns in your codebase automatically.',
      icon: Brain,
    },
    {
      step: '03',
      title: 'Get Actionable Insights',
      description: 'View dashboards, set goals, and receive alerts. Help your team continuously improve their code quality.',
      icon: TrendingUp,
    },
  ]

  return (
    <section id="how-it-works" className="py-24 px-4 sm:px-6 lg:px-8 bg-slate-50 dark:bg-slate-900/50">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          variants={staggerContainer}
          className="text-center mb-16"
        >
          <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-6">
            <Activity className="h-4 w-4 text-emerald-600" />
            <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">Simple Setup</span>
          </motion.div>
          
          <motion.h2 variants={fadeInUp} className="text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white">
            Get Started in Minutes
          </motion.h2>
          
          <motion.p variants={fadeInUp} className="mt-6 text-xl text-slate-600 dark:text-slate-400">
            Three simple steps to better code quality
          </motion.p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          variants={staggerContainer}
          className="grid md:grid-cols-3 gap-8"
        >
          {steps.map((item, index) => (
            <motion.div key={index} variants={fadeInUp} className="relative">
              {/* Connector line */}
              {index < steps.length - 1 && (
                <div className="hidden md:block absolute top-16 left-[60%] w-[80%] h-0.5 bg-gradient-to-r from-violet-500/50 to-transparent" />
              )}
              
              <div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 border border-slate-200 dark:border-slate-700 shadow-lg">
                <div className="flex items-center gap-4 mb-6">
                  <div className="h-14 w-14 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg">
                    <item.icon className="h-7 w-7 text-white" />
                  </div>
                  <span className="text-5xl font-bold text-slate-100 dark:text-slate-800">{item.step}</span>
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-3">{item.title}</h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{item.description}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

// Testimonials Section
function TestimonialsSection() {
  const testimonials = [
    {
      quote: "SQDIS helped us reduce bugs by 40% in just 3 months. The quality scores give our team clear targets to aim for.",
      author: "Sarah Chen",
      role: "Engineering Manager",
      company: "TechCorp",
      avatar: 'SC',
    },
    {
      quote: "Finally, a tool that measures what actually matters. Our code reviews are now data-driven and more effective.",
      author: "Marcus Johnson",
      role: "CTO",
      company: "StartupXYZ",
      avatar: 'MJ',
    },
    {
      quote: "The onboarding insights alone are worth it. We can now track how quickly new developers ramp up.",
      author: "Emily Rodriguez",
      role: "VP Engineering",
      company: "ScaleUp Inc",
      avatar: 'ER',
    },
  ]

  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <GradientOrbs />
      
      <div className="relative max-w-7xl mx-auto">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          variants={staggerContainer}
          className="text-center mb-16"
        >
          <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20 mb-6">
            <Star className="h-4 w-4 text-amber-600 fill-amber-600" />
            <span className="text-sm font-medium text-amber-700 dark:text-amber-300">Loved by Teams</span>
          </motion.div>
          
          <motion.h2 variants={fadeInUp} className="text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white">
            Trusted by Engineering Teams
          </motion.h2>
          
          <motion.div variants={fadeInUp} className="flex items-center justify-center gap-1 mt-6">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="h-6 w-6 fill-amber-400 text-amber-400" />
            ))}
            <span className="ml-3 text-lg text-slate-600 dark:text-slate-400">4.9/5 from 200+ reviews</span>
          </motion.div>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          variants={staggerContainer}
          className="grid md:grid-cols-3 gap-8"
        >
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              variants={scaleIn}
              className="relative group"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-violet-500/10 to-indigo-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative p-8 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg h-full flex flex-col">
                <div className="flex gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed flex-1">"{testimonial.quote}"</p>
                <div className="flex items-center gap-4 mt-6 pt-6 border-t border-slate-100 dark:border-slate-700">
                  <div className="h-12 w-12 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 flex items-center justify-center text-white font-semibold">
                    {testimonial.avatar}
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{testimonial.author}</div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">{testimonial.role}, {testimonial.company}</div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

// Pricing Section
function PricingSection() {
  const plans = [
    {
      name: 'Starter',
      price: 'Free',
      description: 'For small teams getting started',
      features: [
        'Up to 5 developers',
        '3 repositories',
        'Basic SQS metrics',
        'Weekly reports',
        'Community support',
      ],
      cta: 'Get Started',
      popular: false,
    },
    {
      name: 'Team',
      price: '$29',
      period: '/dev/month',
      description: 'For growing engineering teams',
      features: [
        'Unlimited developers',
        'Unlimited repositories',
        'Advanced ML analytics',
        'Sprint & release tracking',
        'Goal setting & alerts',
        'Priority support',
        'API access',
      ],
      cta: 'Start Free Trial',
      popular: true,
    },
    {
      name: 'Enterprise',
      price: 'Custom',
      description: 'For large organizations',
      features: [
        'Everything in Team',
        'SSO & SAML',
        'Custom integrations',
        'Dedicated success manager',
        'SLA guarantee',
        'On-premise option',
        'Custom ML models',
      ],
      cta: 'Contact Sales',
      popular: false,
    },
  ]

  return (
    <section id="pricing" className="py-24 px-4 sm:px-6 lg:px-8 bg-slate-50 dark:bg-slate-900/50">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          variants={staggerContainer}
          className="text-center mb-16"
        >
          <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 mb-6">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium text-blue-700 dark:text-blue-300">Simple Pricing</span>
          </motion.div>
          
          <motion.h2 variants={fadeInUp} className="text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white">
            Start Free, Scale as You Grow
          </motion.h2>
          
          <motion.p variants={fadeInUp} className="mt-6 text-xl text-slate-600 dark:text-slate-400">
            Transparent pricing with no hidden fees
          </motion.p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          variants={staggerContainer}
          className="grid md:grid-cols-3 gap-8"
        >
          {plans.map((plan, index) => (
            <motion.div
              key={index}
              variants={scaleIn}
              className={cn(
                'relative rounded-2xl p-8 h-full flex flex-col',
                plan.popular
                  ? 'bg-gradient-to-b from-violet-600 to-indigo-700 text-white shadow-2xl shadow-violet-500/25 scale-105 z-10'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
              )}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-gradient-to-r from-amber-400 to-orange-400 text-slate-900 text-sm font-semibold rounded-full shadow-lg">
                  Most Popular
                </div>
              )}
              
              <div className={cn('text-lg font-semibold', plan.popular ? 'text-white' : 'text-slate-900 dark:text-white')}>
                {plan.name}
              </div>
              
              <div className="mt-4 flex items-baseline">
                <span className={cn('text-5xl font-bold', plan.popular ? 'text-white' : 'text-slate-900 dark:text-white')}>
                  {plan.price}
                </span>
                {plan.period && (
                  <span className={cn('ml-2', plan.popular ? 'text-violet-200' : 'text-slate-500')}>
                    {plan.period}
                  </span>
                )}
              </div>
              
              <p className={cn('mt-3', plan.popular ? 'text-violet-200' : 'text-slate-600 dark:text-slate-400')}>
                {plan.description}
              </p>
              
              <ul className="mt-8 space-y-4 flex-1">
                {plan.features.map((feature, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <CheckCircle2 className={cn('h-5 w-5 flex-shrink-0', plan.popular ? 'text-violet-200' : 'text-emerald-500')} />
                    <span className={plan.popular ? 'text-white' : 'text-slate-700 dark:text-slate-300'}>
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>
              
              <Link to="/register" className="block mt-8">
                <Button
                  className={cn(
                    'w-full h-12',
                    plan.popular
                      ? 'bg-white text-violet-700 hover:bg-violet-50'
                      : 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white'
                  )}
                >
                  {plan.cta}
                </Button>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

// Trust Section
function TrustSection() {
  const items = [
    {
      icon: Lock,
      title: 'Enterprise Security',
      description: 'SOC 2 compliant. Your code never leaves your infrastructure.',
    },
    {
      icon: Zap,
      title: '5-Minute Setup',
      description: 'No complex configuration. Connect and start seeing insights.',
    },
    {
      icon: Users,
      title: '24/7 Support',
      description: 'Our team is here to help. Average response under 2 hours.',
    },
    {
      icon: GitBranch,
      title: 'Easy Integrations',
      description: 'Works with GitHub, GitLab, Bitbucket, and 50+ tools.',
    },
  ]

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={staggerContainer}
          className="grid md:grid-cols-2 lg:grid-cols-4 gap-8"
        >
          {items.map((item, index) => (
            <motion.div key={index} variants={fadeIn} className="text-center">
              <div className="h-14 w-14 rounded-xl bg-gradient-to-r from-violet-500/10 to-indigo-500/10 flex items-center justify-center mx-auto mb-4">
                <item.icon className="h-7 w-7 text-violet-600" />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-2">{item.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">{item.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

// Final CTA Section
function FinalCTASection() {
  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-violet-600 via-indigo-600 to-purple-700" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff10_1px,transparent_1px),linear-gradient(to_bottom,#ffffff10_1px,transparent_1px)] bg-[size:24px_24px]" />
      
      {/* Glow effects */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl" />
      
      <div className="relative max-w-4xl mx-auto text-center">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={staggerContainer}
        >
          <motion.h2 variants={fadeInUp} className="text-4xl sm:text-5xl font-bold text-white">
            Ready to Ship Better Code?
          </motion.h2>
          
          <motion.p variants={fadeInUp} className="mt-6 text-xl text-violet-100">
            Join 500+ engineering teams using SQDIS to improve code quality.
          </motion.p>
          
          <motion.div variants={fadeInUp} className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register">
              <Button size="lg" className="h-14 px-8 bg-white text-violet-700 hover:bg-violet-50 shadow-xl">
                Start Your Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline" className="h-14 px-8 border-2 border-white/30 text-white hover:bg-white/10">
                Sign In
              </Button>
            </Link>
          </motion.div>
          
          <motion.p variants={fadeInUp} className="mt-6 text-sm text-violet-200">
            14-day free trial • No credit card required • Cancel anytime
          </motion.p>
        </motion.div>
      </div>
    </section>
  )
}

// Footer
function Footer() {
  return (
    <footer className="py-12 px-4 sm:px-6 lg:px-8 bg-slate-900 border-t border-slate-800">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <Link to="/" className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center">
              <BarChart3 className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold text-white">SQDIS</span>
          </Link>
          
          <div className="flex items-center gap-8 text-sm text-slate-400">
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Security</a>
            <a href="#" className="hover:text-white transition-colors">Contact</a>
          </div>
          
          <div className="text-sm text-slate-500">
            © 2025 SQDIS. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  )
}

// Main Landing Page Component
export function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <Header />
      <main>
        <HeroSection />
        <LogosSection />
        <FeaturesSection />
        <HowItWorksSection />
        <TestimonialsSection />
        <PricingSection />
        <TrustSection />
        <FinalCTASection />
      </main>
      <Footer />
    </div>
  )
}
