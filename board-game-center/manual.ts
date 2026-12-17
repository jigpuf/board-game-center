export type ManualSection = {
  id: string
  heading: string
  body: string[]
}

export type Manual = {
  title: string
  sections: ManualSection[]
}
