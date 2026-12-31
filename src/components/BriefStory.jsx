export default function BriefStory() {
  return (
    <div className="story-copy">
      <svg viewBox="0 0 150 104" width="140" aria-hidden="true" fill="none">
        <g stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M12 57C-6 36 17 8 48 16S120 3 123 30M136 65C155 92 97 105 80 90" strokeDasharray="3 6"/>
          <g transform="rotate(-9 55 48)">
            <rect x="20" y="26" width="76" height="53" rx="8" fill="#f7e4bb"/>
            <path d="M22 29L53 55Q58 59 63 55L94 29M22 76L47 51M94 76L69 51" stroke="#754832"/>
          </g>
          <path d="M83 46H119Q129 46 129 56V72Q129 82 119 82H115L118 93L100 82H83Q73 82 73 72V56Q73 46 83 46Z" fill="#285744"/>
          <path d="M88 64h.1m12 0h.1m12 0h.1" strokeWidth="5"/>
          <path d="M110 12v12m-6-6h12m15 14h8m-4-4v8"/>
        </g>
      </svg>
      <h1>
        <span>One message.</span>{' '}
        <span>Two interpretations.</span>{' '}
        <em>Zero silent assumptions.</em>
      </h1>
      <p>Turn a client’s request into a clear brief and the questions worth asking.</p>
    </div>
  )
}
