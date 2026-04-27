
import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
    Search,
    Mail,
    Calendar,
    Loader2,
    User,
} from 'lucide-react'
import {
    Card,
    CardContent,
    Input,
    Avatar,
    Badge,
} from '@/components/ui'
import { useOrganizationStore } from '@/stores/organizationStore'
import { membersService } from '@/services'
import type { OrganizationMember, UserRole } from '@/types'

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { staggerChildren: 0.05 },
    },
}

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
}

function RoleBadge({ role }: { role: UserRole }) {
    const variants: Record<UserRole, 'default' | 'secondary' | 'success' | 'warning'> = {
        OWNER: 'success',
        ADMIN: 'default',
        TEAM_LEAD: 'warning',
        DEVELOPER: 'secondary',
        VIEWER: 'secondary',
    }

    return (
        <Badge variant={variants[role]}>
            {role.replace('_', ' ')}
        </Badge>
    )
}

export const DevelopersPage = () => {
    const [searchQuery, setSearchQuery] = useState('')
    const [members, setMembers] = useState<OrganizationMember[]>([])
    const [loading, setLoading] = useState(true)
    const { currentOrganization } = useOrganizationStore()

    useEffect(() => {
        const fetchMembers = async () => {
            if (!currentOrganization) return

            try {
                setLoading(true)
                const data = await membersService.getAll(currentOrganization.id)
                // Adjust based on actual API response structure (array vs object with items)
                const membersList = Array.isArray(data) ? data : (data.items || data.members || [])
                // Filter out VIEWERS if we strictly want "Developers" (optional, keeping all for now)
                setMembers(membersList)
            } catch (err) {
                console.error('Failed to fetch developers:', err)
                setMembers([])
            } finally {
                setLoading(false)
            }
        }
        fetchMembers()
    }, [currentOrganization])

    const filteredMembers = useMemo(() => {
        return members.filter(
            (member) =>
                member.user?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                member.user?.email?.toLowerCase().includes(searchQuery.toLowerCase())
        )
    }, [searchQuery, members])

    if (!currentOrganization) {
        return (
            <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                <p className="mt-4 text-slate-500">Loading organization...</p>
            </div>
        )
    }

    return (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-6"
        >
            {/* Header */}
            <motion.div variants={itemVariants} className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Developers</h1>
                    <p className="mt-1 text-slate-500 dark:text-slate-400">
                        Browse all developers and team members in {currentOrganization.name}
                    </p>
                </div>
                <div className="w-full md:w-auto">
                    <Input
                        type="text"
                        placeholder="Search developers..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        icon={<Search className="h-4 w-4" />}
                        className="w-full md:w-64"
                    />
                </div>
            </motion.div>

            {/* Grid */}
            {loading ? (
                <div className="flex justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                </div>
            ) : filteredMembers.length === 0 ? (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                        <User className="h-12 w-12 text-slate-300 mb-4" />
                        <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100">No developers found</h3>
                        <p className="text-slate-500">Try adjusting your search terms</p>
                    </CardContent>
                </Card>
            ) : (
                <motion.div
                    variants={containerVariants}
                    className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                >
                    {filteredMembers.map((member) => (
                        <motion.div key={member.id} variants={itemVariants}>
                            <Link to={`/ developers / ${member.user.id} `}>
                                <Card hover className="h-full transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
                                    <CardContent className="flex flex-col items-center p-6 text-center">
                                        <Avatar
                                            src={member.user.avatarUrl}
                                            alt={member.user.name}
                                            size="xl"
                                            className="mb-4 h-24 w-24 border-4 border-slate-50 dark:border-slate-800"
                                        />

                                        <h3 className="mb-1 text-lg font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                                            {member.user.name}
                                        </h3>

                                        <div className="mb-4 flex items-center justify-center gap-2">
                                            <RoleBadge role={member.role} />
                                        </div>

                                        <div className="flex w-full flex-col gap-2 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
                                            <div className="flex items-center justify-center gap-2 text-slate-500">
                                                <Mail className="h-3.5 w-3.5" />
                                                <span className="truncate max-w-[180px]">{member.user.email}</span>
                                            </div>
                                            <div className="flex items-center justify-center gap-2 text-slate-500">
                                                <Calendar className="h-3.5 w-3.5" />
                                                <span>Joined {new Date(member.joinedAt).toLocaleDateString()}</span>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </Link>
                        </motion.div>
                    ))}
                </motion.div>
            )}
        </motion.div>
    )
}
