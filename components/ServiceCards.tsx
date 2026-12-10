import Link from 'next/link';
import './service-cards.css';

type Service = {
  title: string;
  text: string;
  image: string;
  alt: string;
  button: string;
  href: string;
};

const services: Service[] = [
  {
    title: 'طلب صيانة',
    text: 'اطلب صيانة لجهازك واحجز خدمتك بسهولة.',
    image: '/img/siana.jpeg',
    alt: 'فني صيانة يصلح غسالة',
    button: 'اطلب صيانة',
    href: '/maintenance',
  },
  {
    title: 'طلب جهاز',
    text: 'اطلب الجهاز اللي محتاجه وحدد المواصفات المناسبة ليك.',
    image: '/img/aghza.jpeg',
    alt: 'مجموعة أجهزة منزلية',
    button: 'اطلب جهاز',
    href: '/appliances',
  },
  {
    title: 'طلب إكسسوارات وقطع غيار',
    text: 'كل اللي جهازك محتاجه من إكسسوارات وقطع غيار.',
    image: '/img/acssiros.jpeg',
    alt: 'إكسسوارات وقطع غيار',
    button: 'اطلب إكسسوارات',
    href: '/spare-parts',
  },
];

export default function ServiceCards() {
  return (
    <section className="services">
      <div className="services__grid">
        {services.map((s) => (
          <article className="service-card" key={s.href}>
            <div className="service-card__media">
              <img src={s.image} alt={s.alt} />
            </div>

            <div className="service-card__body">
              <h3 className="service-card__title">{s.title}</h3>
              <p className="service-card__text">{s.text}</p>
            </div>

            <Link href={s.href} className="service-card__btn">
              {s.button}
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
