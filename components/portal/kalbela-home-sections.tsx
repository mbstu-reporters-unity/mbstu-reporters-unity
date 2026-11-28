{/* ৫. অনলাইন জরিপ ও ভিডিও ক্যারোসেল */}
      {(isSectionVisible(sections, "polls") || isSectionVisible(sections, "reels")) && (
        <section className="border-b border-[var(--theme-card-border)] py-5 sm:py-7 bg-transparent overflow-hidden">
          <div className="mx-auto grid grid-cols-1 max-w-7xl gap-5 px-3 sm:px-6 lg:grid-cols-2 lg:px-8 items-start">
            {isSectionVisible(sections, "polls") && (
              <div className="min-w-0 w-full">
                <PollWidget kalbela />
              </div>
            )}
            {isSectionVisible(sections, "reels") && (
              <div className="min-w-0 w-full">
                <FbReelsSection
                  standalone
                  showHeading
                  sectionId="reels-hub"
                  displayMode="landscape"
                  newspaper
                  prefetchedReels={reelsWithViews}
                />
              </div>
            )}
          </div>
        </section>
      )}
