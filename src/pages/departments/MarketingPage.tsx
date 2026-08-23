import DepartmentPage from './DepartmentPage'

export default function MarketingPage() {
  return (
    <DepartmentPage
      title="Marketing"
      subtitle="Outreach, sponsorships, socials, and team visibility work live here."
      pageKey="deps-marketing"
      stats={[
        { label: 'Campaigns', value: '3' },
        { label: 'Sponsors', value: '5' },
        { label: 'Posts', value: '12' },
      ]}
      highlights={['Sponsor outreach', 'Social content', 'Events']}
    />
  )
}
